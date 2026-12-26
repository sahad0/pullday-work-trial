# Pullday backend

The server for the Pullday app: a Hono API in TypeScript on Supabase (Postgres and one Edge Function). The same code runs on Node for local work. `SPEC.md` describes the exact behaviour.

Hosted base URL: `https://hufoygzgcupmvtczgucs.supabase.co/functions/v1/api`

## Layout

```
supabase/functions/api/
  index.ts      entry on Supabase
  app.ts        connects the features
  auth/         sign up, log in, log out, session check
  me/           the user and their timezone
  cards/        search, one card, catalogue
  collection/   the user's cards
  daily/        today's cards, completing a day, streak, reward
  debug/        developer routes
  seeds/        test account states
  shared/       database, settings, errors, body reading, days, users, card shape
db/schema.sql          our tables (`cards` comes from ../data/schema.sql, unchanged)
src/dev-server.ts      entry on Node
scripts/               setup and card images
test/                  tests that call a running server
```

## Run it locally

You need Node 22 or newer and a Postgres database with the `pgcrypto` extension available. A Supabase project has it.

From `backend/`:

1. Copy `.env.example` to `.env.local`. Set `DATABASE_URL` to your database, `DECK_SECRET` to any long random text and `DEBUG_TOOLS=1`. For Supabase use the "Session pooler" connection string.
2. `npm install`
3. `npm run setup` creates the tables, loads the 1,993 cards from `../data/data.sql` and creates the test accounts. It is safe to run again.
4. `npm run dev` starts the API on `http://localhost:8787`.

`npm test` runs the tests against the hosted server, not the local one. It needs `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `DATABASE_URL_SESSION` and `DECK_SECRET` of that project in `.env.local`. Set `API_URL` to test another one. `npm run test:cleanup` deletes the users they created. `npm run typecheck` checks the types.

## Images

The original card images are 1 to 4 MB each. `npm run images` makes small versions once and stores them in the public `cards` bucket:

- `thumb/<id>.webp`, up to 360 px wide
- `large/<id>.webp`, up to 1080 px wide
- a ThumbHash in `card_images.placeholder`, to show while the image loads

It needs `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `DATABASE_URL_SESSION` in `.env.local`.

If an original cannot be downloaded or decoded, the card gets `image_ok = false` and no URLs. If storage or the database fails, the run stops. Run it again to continue: finished and failed cards are skipped.

`npm run images -- --retry-failed` tries the failed cards again. `--limit 20` and `--ids c_0001,c_0002` are for testing.

## Deploy

Set `SUPABASE_PROJECT_REF` and `SUPABASE_ACCESS_TOKEN` in `.env.local`, then run `npm run deploy`.

Before the first deploy, set the function's secrets, with `SUPABASE_ACCESS_TOKEN` in your shell:

```
npx supabase@3.7.0 secrets set DECK_SECRET=<value> DEBUG_TOOLS=1 --remote=<ref> --yes
```

Changing `DECK_SECRET` changes everyone's daily cards.

## Test accounts

The password for all of them is `pullday123`. The first sign-in of a new day puts an account back to its starting state. After that, signing in again on the same day, also on a second phone, changes nothing. An account is not put back either when a phone that was still signed in already finished a challenge that day. Only opening Today does not count. `POST /debug/reset-account` puts one account back at once. `npm run setup` makes the next sign-in of all five do it.

| Email | State |
|---|---|
| `new@pullday.test` | Nothing done yet, sees the introduction |
| `today@pullday.test` | Streak of 12, today not done, 12 cards |
| `done@pullday.test` | Streak of 30, today done, 30 cards |
| `missed@pullday.test` | Missed yesterday: streak 0, best 40, 40 cards |
| `collector@pullday.test` | 300 cards, no finished days |

## Routes

All routes except health, signup and login need `Authorization: Bearer <token>`.

| Route | What it does |
|---|---|
| `GET /health` | Checks the API and the database |
| `POST /auth/signup` | Creates an account and signs in |
| `POST /auth/login` | Signs in |
| `POST /auth/logout` | Ends the session |
| `GET /me` | The user, their streak and their day |
| `PUT /me/timezone` | Changes the timezone |
| `POST /me/onboarded` | Remembers that the introduction was finished or skipped |
| `GET /cards` | Search, sort and page through the cards |
| `GET /cards/:id` | One card |
| `GET /catalogue` | Every card, without story and price history |
| `GET /collection` | The user's cards |
| `GET /daily` | Today's 8 cards |
| `POST /daily/complete` | Finishes a day and gives the reward card |
| `POST /debug/time` | Moves the user's day by 1 or -1 |
| `POST /debug/reset-today` | Undoes today's finish |
| `POST /debug/reset-account` | Puts the account back to its start |

The `/debug` routes only exist when `DEBUG_TOOLS=1`. Then they work for any signed-in user, not only for test accounts, and they change only that user. A real release must leave this switch off.
