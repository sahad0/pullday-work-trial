# Backend spec

The build reference for the Pullday server. `DECISIONS.md` says why; this file says exactly what.

## Stack

- Supabase: Postgres, one Edge Function named `api`, one public Storage bucket named `cards`.
- The API is a Hono app in TypeScript. It must run in two places from the same source:
  - Supabase Edge Function (Deno) for the hosted server.
  - Node (`npm run dev`) for local runs, against any Postgres `DATABASE_URL`.
- Database access: `postgres` (postgres.js), parameterised queries only. On the Edge Function it connects with the `SUPABASE_DB_URL` secret, with `prepare: false`.
- `verify_jwt = false` for the function. The app has its own login.
- Every table has row level security enabled and no policies, so Supabase's auto-generated REST API cannot read or write them. The API connects as the database owner.
- Base URL: `https://<ref>.supabase.co/functions/v1/api`.

## Platform facts (proven on the real project)

- Deploy, from `backend/` with `SUPABASE_ACCESS_TOKEN` set: `npx supabase@3.7.0 functions deploy api --remote=<ref> --use-api --no-verify-jwt --yes`. No Docker.
- The function reads `SUPABASE_DB_URL`. It is a direct connection and the database allows 60 in total, so each function worker keeps a pool of at most 2 with a short idle timeout. If a `DB_URL` secret is set it is used instead (the transaction pooler).
- postgres.js is used with `prepare: false` and `max_pipeline: 1`.
- Days are passed to and from the database as `YYYY-MM-DD` strings, never as JS `Date`.
- bcrypt lives at `extensions.crypt` / `extensions.gen_salt`. One cost-10 hash takes about 60 ms.
- `npm run setup` creates `cards` from the given `data/schema.sql` (unchanged), applies `db/schema.sql` for our own tables, loads the cards and creates the seed logins, over the session pooler. It is safe to run twice. `npm run deploy` wraps the deploy command.
- `functions/api/deno.json` and `package.json` pin the same versions of `hono` and `postgres`.

## Layout

```
backend/
  SPEC.md  README.md  package.json  .env.example  .env.local (ignored)
  db/schema.sql                our own tables, in one file (`cards` comes from `data/schema.sql`)
  supabase/config.toml
  supabase/functions/api/      the Hono app, one folder per feature (index.ts is the Deno entry)
  src/dev-server.ts            Node entry for local runs
  scripts/setup.mjs            tables, cards and seed logins
  scripts/images.mjs           small versions of the card images
  test/                        integration tests, run against a base URL
```

## Settings (one module)

`CARDS_PER_DAY = 8`, `RARITIES = ['common','rare','holo']`, `DIRECTIONS = { left:'common', right:'rare', up:'holo' }`, `SESSION_DAYS = 30`. Secrets from env: `DECK_SECRET`, `DEBUG_TOOLS` (`1` enables `/debug/*`).

## Tables

- `cards`: exactly as given in `data/schema.sql`. Nothing is added to it.
- `card_images`: `card_id text pk references cards`, `thumb_url text`, `large_url text`, `placeholder text`, `image_ok boolean not null default true`. A card with no row counts as working, with null URLs.
- `users`: `id uuid pk`, `email text unique` (stored lower case), `password_hash text` (pgcrypto bcrypt), `timezone text`, `debug_offset_days int default 0`, `day_high_water date`, `seed_kind text` (null for normal users), `created_at`, `onboarded boolean not null default false` (finished or skipped the introduction).
- `sessions`: `token_hash text pk` (sha256 of the token), `user_id`, `created_at`, `expires_at`, `revoked_at`.
- `daily_issues`: `(user_id, day) pk`, `first_issued_at`. One row the first time a day's cards are sent to a user.
- `completions`: `(user_id, day) pk`, `unique (user_id, request_id)`, `deck_day date`, `answers jsonb`, `completed_at_client timestamptz`, `received_at timestamptz default now()`, `timezone text`, `reward_card_id text null references cards`.
- `user_cards`: `(user_id, card_id) pk`, `acquired_day date`, `source text check in ('daily','seed')`.

## Time

- `effective_now = now() + debug_offset_days * interval '1 day'`.
- `local_day = (effective_now at time zone users.timezone)::date`.
- `today = greatest(local_day, day_high_water)`. Every authenticated daily, me and complete call stores `today` back into `day_high_water`.
- Timezones are checked against `pg_timezone_names`. An unknown name is a 400.
- `PUT /me/timezone` and a login that sends a timezone store it. The same statement first stores `today` in the old timezone into `day_high_water`.

## Deck

`deck(user, day)` = the first `CARDS_PER_DAY` cards ordered by `md5(user_id || ':' || day || ':' || DECK_SECRET || ':' || card.id)`. Same input, same cards, always. Cards with broken images are included.

## Streak

Nothing is stored. The streak is counted from the user's finished days. Each finished day has its `day`, the `timezone` it was finished in, and `received_at` (the user's effective now at that moment, so it follows the debug offset).

- Two finished days `prev` and `cur` are in a row when `cur.day = prev.day + 1`, or when `cur.day = prev.day + 2` and `cur.received_at`, seen in `prev.timezone`, falls on `prev.day + 1` (a traveller whose calendar skipped a day).
- Current streak: take the finished days up to `today`. If the newest is `today` or `today - 1`, it is the number of days in a row ending at it. Otherwise it is `0`.
- `bestStreak`: the longest run of days in a row over all finished days.

## Routes

All bodies and responses are JSON in the shapes of `src/api/contract.ts`. Errors are `{ "error": { "code": string, "message": string } }`. Every route except signup, login and health needs `Authorization: Bearer <token>`; a missing, expired or revoked token is a 401.

| Route | Behaviour |
|---|---|
| `POST /auth/signup` | `{email, password, timezone}`. Password at least 6 characters. 409 `email_taken`. Returns `Session`. |
| `POST /auth/login` | `{email, password, timezone?}`. 401 `invalid_credentials`. If `timezone` is sent it is stored. A seed account that was built on an earlier day, and has no challenge finished today, is reset to its starting state first (see Seeds). Returns `Session`. |
| `POST /auth/logout` | Revokes the token. |
| `GET /me` | `Me` plus `today`, `bestStreak`, `todayCompleted`, `debugOffsetDays`, `onboarded`. `serverTime` is `effective_now`. |
| `PUT /me/timezone` | `{timezone}`. Returns `Me`. |
| `POST /me/onboarded` | No body. Sets `onboarded = true` for the signed-in user. Safe to repeat. Returns `Me`. |
| `GET /cards` | `q` (matches card name or set name, case-insensitive, wildcards escaped, max 100 chars), `sort` (`name`, `price`, `grade`, `year`, `title`, `rarity`, `acquired`), `order` (`asc` default, `desc`), `filter` (`all` default, `owned`, `missing`), `view` (`full` default; `tile` returns light rows with `owned`, plus `counts`), `cursor`, `limit` (default 50, max 100). The cursor encodes the sort value and the card id, so ties never skip or repeat a card. |
| `GET /cards/:id` | One card, plus `compared` (`cards`, `sameRarity`, `moreCopies`: how many cards there are, have its rarity, and have more copies) and `setCards` (the other cards of the same game and set, fewest copies first). Both are counted by queries on `cards`. 404 `card_not_found`. |
| `GET /catalogue` | Every card without `story` and `priceHistory`, plus a `version` string. |
| `GET /collection` | `{ cardIds, items: [{cardId, acquiredDay}] }`. |
| `GET /daily` | `DailyChallenge` for `today` plus `reward` (when completed), `config` (`cardsPerDay`, `rarities`, `directions`) and `serverTime`. Writes `daily_issues` for `today` only, so the cards of a later day are never sent early. |
| `POST /daily/complete` | See below. |
| `POST /debug/time` | `{deltaDays}` (1 or -1). Adds to `debug_offset_days`, clears `day_high_water`. Returns `Me`. |
| `POST /debug/reset-today` | Deletes today's completion and its reward card. Returns `Me`. |
| `POST /debug/reset-account` | Seed account: back to its starting state. Other account: deletes completions and cards, offset 0. Also sets `onboarded` back: `false`, or `true` for the four old-player seed accounts. Returns `Me`. |
| `GET /health` | `{ ok: true }`, and checks the database answers. |

`/debug/*` returns 404 unless `DEBUG_TOOLS=1`.

## Card shape

Contract `Card`, with `grade` and `priceCents` as numbers, `priceHistory` as `[{date, priceCents}]`, plus `thumbUrl`, `largeUrl`, `placeholder` (each `string | null`) and `imageOk`.

## `POST /daily/complete`

One transaction, with the user's row locked (`select ... for update`).

1. Validate: `requestId` (1 to 100 chars), `day` (`YYYY-MM-DD`), `completedAt` (ISO), `answers` (exactly `CARDS_PER_DAY`, each guess a known rarity). Else 400 `invalid_request`.
2. A completion with this `requestId` exists: same `day` returns it with `alreadyCompleted: true`; a different `day` is 409 `request_id_reused`.
3. `day > today` is 422 `day_in_future`. An old day has no limit: step 6 decides.
4. A completion for `(user, day)` exists: return its reward and the current streak with `alreadyCompleted: true`.
5. The answer card ids, in order, must equal `deck(user, day)` (`deck_day = day`) or `deck(user, day - 1)` (`deck_day = day - 1`, the midnight case). Else 422 `cards_mismatch`.
6. `daily_issues` must have `(user, deck_day)`. Else 422 `not_issued`. Another completion of this user already has this `deck_day`: 422 `deck_already_used`.
7. Reward: the first card the user does not own whose `card_images.image_ok` is not false, ordered by `md5(user_id || ':' || day || ':' || DECK_SECRET || ':reward:' || card.id)`. If the user owns every such card the reward is `null`.
8. Insert the completion and the `user_cards` row.
9. Return `{ reward, streak, alreadyCompleted: false }`. `streak` is the current streak.

## Seeds

Password `pullday123`. Built relative to the account's `today`. Reset by `/debug/reset-account`, and by a login when the account was last reset on an earlier day. `users.created_at` holds the time of the last reset. It is compared with now, both as a day in the account's timezone and without `debug_offset_days`. So a second login on the same day changes nothing, and moving the day does not cause a reset. A login also resets nothing when a challenge was really finished on the current real day, by a phone that was still signed in: a `completions` row whose `request_id` does not start with `seed-` and whose `received_at`, minus `debug_offset_days`, is on that day. Only loading the cards does not count. The exception is `created_at` = 1970 (from `npm run setup`), which always resets. A reset also sets `debug_offset_days = 0` and clears `day_high_water`.

`onboarded` starts as `false` for `new` and `true` for the other four. Every reset puts it back. `npm run setup` sets `created_at` to 1970, so the next login resets the account.

| Email | `seed_kind` | State |
|---|---|---|
| `new@pullday.test` | `new` | Nothing. |
| `today@pullday.test` | `today` | Completions for `today-12 .. today-1`. 12 cards. |
| `done@pullday.test` | `done` | Completions for `today-29 .. today`. 30 cards. |
| `missed@pullday.test` | `missed` | Completions for `today-41 .. today-2`. 40 cards. Current streak 0. |
| `collector@pullday.test` | `collector` | 300 cards (`source = 'seed'`): the first 300 ids whose number is `1 mod 6`, as in the starter's `data/owned.ts`. No completions. |

Each seeded completion has a reward card.

## Images

`scripts/images` downloads each original once, writes `thumb` (360 px wide WebP) and `large` (1080 px wide WebP) to the `cards` bucket, computes a small placeholder hash, and writes the card's `card_images` row. A download that fails or is not an image sets `image_ok = false` and leaves the URLs null. The script can be re-run and skips cards already done.

## Tests

Integration tests against a base URL, using fresh signups and the debug routes. They are in `test/`, one file for each topic.
