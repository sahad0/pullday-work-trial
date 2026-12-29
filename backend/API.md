# Pullday API

The server decides everything that has value: which day it is for the user, which 8 cards they get, whether a day is finished, which reward card they win, and their streak. The phone shows the cards and collects the swipes. It also says for which day a finish is, because it may have been offline. The server checks that day: see [The day of a finish](#the-day-of-a-finish).

| | |
|---|---|
| Hosted base URL | `https://hufoygzgcupmvtczgucs.supabase.co/functions/v1/api` |
| Local base URL | `http://localhost:8787` |

**Login.** Sign up or log in to get a token. Send it on every other call as `Authorization: Bearer <token>`. Only signup, login and health work without it. A token lasts 30 days, or until logout.

**Format.** Bodies and responses are JSON. Days are `YYYY-MM-DD` in the user's timezone. Times are ISO 8601. Money is whole cents. A success is always HTTP 200.

**Errors.** Every error from our code has the same shape. Use `code` in the app, not `message`.

```json
{ "error": { "code": "unauthorized", "message": "Sign in again." } }
```

| Code | HTTP | When |
|---|---|---|
| `invalid_request` | 400 | A field is missing, has the wrong type, or breaks a limit |
| `invalid_timezone` | 400 | The timezone name is unknown |
| `unauthorized` | 401 | The token is missing, wrong, expired or logged out |
| `invalid_credentials` | 401 | Wrong email or password |
| `not_found` | 404 | No such route, or a `/debug` route while debug tools are off |
| `card_not_found` | 404 | No card has this id |
| `email_taken` | 409 | The email already has an account |
| `request_id_reused` | 409 | The `requestId` was already used for another day |
| `day_in_future` | 422 | The day has not started for this user |
| `cards_mismatch` | 422 | Wrong cards, or the right cards in the wrong order |
| `not_issued` | 422 | The user never downloaded these cards |
| `deck_already_used` | 422 | These cards already finished another day |
| `internal` | 500 | Something failed on the server |

An unknown route without a valid token gives 401, because the token is checked first.

## All routes

| Method | Path | Needs login | Purpose |
|---|---|---|---|
| POST | `/auth/signup` | no | Create an account and get a token |
| POST | `/auth/login` | no | Get a token |
| POST | `/auth/logout` | yes | End this session |
| GET | `/me` | yes | The user, their day and their streak |
| PUT | `/me/timezone` | yes | Change the timezone |
| POST | `/me/onboarded` | yes | The introduction was finished or skipped |
| GET | `/cards` | yes | Search, sort and page through the cards |
| GET | `/cards/:id` | yes | One card |
| GET | `/catalogue` | yes | Every card, in a shorter form |
| GET | `/collection` | yes | The cards the user owns |
| GET | `/daily` | yes | Today's 8 cards |
| POST | `/daily/complete` | yes | Finish a day and get the reward |
| POST | `/debug/time` | yes | Move the user's day by 1 |
| POST | `/debug/reset-today` | yes | Undo today's finish |
| POST | `/debug/reset-account` | yes | Put the account back to its start |
| GET | `/health` | no | Check that the server and database work |

In the tables below, **Source** says where a field comes from: `contract` is the original `src/api/contract.ts`, `added` is ours. Every route that needs login can return `unauthorized`, and every route can return `internal`. These two are not repeated.

In the examples, `$API` is the base URL. All were captured from the hosted server. Long values are cut with `...`.

## auth

### POST /auth/signup

Creates an account and signs the user in. The app has no sign-up screen: only the tests call this route.

| Request field | Type | Required | Rules |
|---|---|---|---|
| `email` | string | yes | Up to 254 characters. Stored in lower case |
| `password` | string | yes | At least 6 characters, at most 72 bytes |
| `timezone` | string | yes | IANA name, for example `Asia/Kolkata` |

| Response field | Type | Source | Meaning |
|---|---|---|---|
| `token` | string | contract | Send this on every call |
| `userId` | string | contract | The user's id |

Errors: `invalid_request`, `invalid_timezone`, `email_taken`.

```bash
curl -X POST $API/auth/signup -H 'Content-Type: application/json' \
  -d '{"email":"t-7ff481a7-...@test.pullday.dev","password":"<password>","timezone":"Asia/Kolkata"}'
```
```json
{ "token": "<token>", "userId": "b71bdc42-a248-47b4-8ec3-837b9201324f" }
```

### POST /auth/login

Signs the user in. A test account is put back to its starting state first, but only at its first sign-in of a new day, and not when a phone that was still signed in already finished a challenge that day.

| Request field | Type | Required | Rules |
|---|---|---|---|
| `email` | string | yes | Upper or lower case |
| `password` | string | yes | |
| `timezone` | string | no | Our addition. When sent, it becomes the user's timezone. Without it the server keeps the last one. The app signs in once more without it after `invalid_timezone` |

The response is the same as signup.

An unknown email and a wrong password give the same error.

Errors: `invalid_request`, `invalid_timezone`, `invalid_credentials`.

```bash
curl -X POST $API/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"today@pullday.test","password":"pullday123","timezone":"Asia/Kolkata"}'
```
```json
{ "token": "<token>", "userId": "7e26d9af-840a-4460-a674-033fc208b019" }
```

### POST /auth/logout

Ends the session of the token that was sent. Other devices stay signed in. This route is our addition. No body.

| Response field | Type | Source | Meaning |
|---|---|---|---|
| `ok` | boolean | added | Always `true` |

```bash
curl -X POST $API/auth/logout -H 'Authorization: Bearer <token>'
```
```json
{ "ok": true }
```

## me

### GET /me

Returns the user, their day and their streak. No parameters. This shape is called **Me** below.

| Response field | Type | Source | Meaning |
|---|---|---|---|
| `userId` | string | contract | The user's id |
| `email` | string | contract | Lower case |
| `timezone` | string | contract | IANA name |
| `streak` | number | contract | The streak now. 0 if it is broken |
| `lastCompletedDay` | string or null | contract | The last finished day, up to today |
| `serverTime` | string | contract | The server's clock, plus any debug days |
| `bestStreak` | number | added | The highest streak in the user's history |
| `today` | string | added | The user's current day |
| `todayCompleted` | boolean | added | Is today finished? |
| `debugOffsetDays` | number | added | Days moved with `/debug/time`. Normally 0 |
| `onboarded` | boolean | added | Has the user finished or skipped the introduction? |

```bash
curl $API/me -H 'Authorization: Bearer <token>'
```
```json
{
  "userId": "7e26d9af-840a-4460-a674-033fc208b019",
  "email": "today@pullday.test",
  "timezone": "Asia/Kolkata",
  "streak": 12,
  "bestStreak": 12,
  "lastCompletedDay": "2026-12-21",
  "today": "2026-12-22",
  "todayCompleted": false,
  "serverTime": "2026-12-22T11:33:59.937Z",
  "debugOffsetDays": 0,
  "onboarded": true
}
```

### PUT /me/timezone

Changes the user's timezone. Their day never goes backwards because of it.

| Request field | Type | Required | Rules |
|---|---|---|---|
| `timezone` | string | yes | IANA name. Old names such as `Asia/Calcutta` also work |

The response is **Me**. Errors: `invalid_request`, `invalid_timezone`.

```bash
curl -X PUT $API/me/timezone -H 'Authorization: Bearer <token>' \
  -H 'Content-Type: application/json' -d '{"timezone":"Europe/London"}'
```
```jsonc
{ "timezone": "Europe/London", "today": "2026-12-22", "streak": 0 /* rest of Me */ }
```

### POST /me/onboarded

Remembers that the user finished or skipped the introduction. Our addition. No body. It can only set `true`, and only for the signed-in user. Calling it again changes nothing.

The response is **Me**. Errors: none of its own.

```bash
curl -X POST $API/me/onboarded -H 'Authorization: Bearer <token>'
```
```jsonc
{ "onboarded": true /* rest of Me */ }
```

## cards

### GET /cards/:id

Returns one card. The id goes in the path, for example `c_0001`. The table is the shape called **Card** below. Only this route adds `compared` and `setCards` to it.

| Response field | Type | Source | Meaning |
|---|---|---|---|
| `id` | string | contract | The card's id |
| `game` | string | contract | `pokemon` or `onepiece` |
| `setName`, `cardName` | string | contract | Names |
| `cardNumber`, `variety` | string or null | contract | Null when the card has none |
| `year` | number or null | contract | Print year |
| `grader`, `certNumber` | string | contract | Who graded it, and the grading number |
| `grade` | number | contract | 1 to 10, half grades allowed |
| `rarity` | string | contract | `common`, `rare` or `holo`. The right answer for a swipe |
| `priceCents` | number | contract | Price in US cents |
| `population` | number | contract | Copies that exist at this grade |
| `story` | string | contract | Text about the card |
| `imageUrl` | string | contract | The original photo. Large, and sometimes broken |
| `priceHistory` | array | contract | `{ date, priceCents }`, oldest first |
| `thumbUrl` | string or null | added | Small WebP, up to 360 px wide. For grids |
| `largeUrl` | string or null | added | WebP, up to 1080 px wide. For a full card |
| `placeholder` | string or null | added | ThumbHash in base64. A blur to show while loading |
| `imageOk` | boolean | added | `false` when the original is broken. The three fields above are then null |

Only in `GET /cards/:id`, for the page of the card. An older server does not send them, and the app then leaves those lines out:

| Response field | Type | Source | Meaning |
|---|---|---|---|
| `compared.cards` | number | added | Every card there is |
| `compared.sameRarity` | number | added | Cards with the rarity of this card, itself included. "1 in 10" |
| `compared.moreCopies` | number | added | Cards with more copies than this one. "Rarer than 91% of all cards" is this number out of `cards` |
| `setCards` | array | added | The other cards of the same game and set, fewest copies first. Empty when it is the only one. Each has `id`, `cardName`, `rarity`, `thumbUrl` (string or null), `priceCents` and `population` |

The app compares `population` itself to see whether the card is the rarest of its set.

Errors: `card_not_found`.

```bash
curl $API/cards/c_0001 -H 'Authorization: Bearer <token>'
```
```jsonc
{
  "id": "c_0001", "game": "onepiece",
  "setName": "ONE PIECE TOURNAMENT PACK VOL.7", "cardName": "SHURA",
  "cardNumber": "106", "year": 2024,
  "variety": null,
  "grader": "PSA", "certNumber": "61233732",
  "grade": 10, "rarity": "common",
  "priceCents": 885, "population": 133,
  "imageUrl": "https://d1htnxwo4o0jhw.cloudfront.net/cert/162204543/...jpg",
  "thumbUrl": "https://hufoygzgcupmvtczgucs.supabase.co/storage/.../thumb/c_0001.webp",
  "largeUrl": "https://hufoygzgcupmvtczgucs.supabase.co/storage/.../large/c_0001.webp",
  "placeholder": "GggKDAKn92eYWIp3d2gMdqPypw==",
  "imageOk": true,
  "story": "SHURA was printed in 2024 as part of ...",
  "priceHistory": [
    { "date": "2026-08-10", "priceCents": 827 }
    // 12 more weeks
  ],
  "compared": { "cards": 1993, "sameRarity": 1486, "moreCopies": 786 },
  "setCards": [
    { "id": "c_0533", "cardName": "TRAFALGAR LAW", "rarity": "rare", "thumbUrl": "https://.../thumb/c_0533.webp", "priceCents": 40259, "population": 26 }
    // 1 more
  ]
}
```

### GET /cards

Searches, sorts and pages through all 1,993 cards.

| Query field | Type | Required | Rules |
|---|---|---|---|
| `q` | string | no | Found in the card name or set name. Upper or lower case. Up to 100 characters |
| `sort` | string | no | `name` (default), `price`, `grade` or `year`. Our additions: `title` (the name without the print prefix `FA/` or `2Y/`), `rarity` (common, rare, holo) and `acquired` (the day this user got the card; cards they do not own count as the oldest) |
| `order` | string | no | Our addition. `asc` (default) or `desc` |
| `filter` | string | no | Our addition. `all` (default), `owned` or `missing`, for the signed-in user |
| `view` | string | no | Our addition. `full` (default) or `tile`. See below |
| `limit` | number | no | 1 or more. Default 50. Above 100 is treated as 100 |
| `cursor` | string | no | `nextCursor` from the page before. Keep `q`, `sort`, `order` and `filter` the same |

| Response field | Type | Source | Meaning |
|---|---|---|---|
| `items` | Card[] | contract | One page of cards |
| `nextCursor` | string or null | contract | Send it to get the next page. Null on the last page |

The cursor holds the last card's sort value and id. So cards with the same price are never skipped or repeated.

Errors: `invalid_request`.

```bash
curl "$API/cards?q=pikachu&sort=price&order=desc&limit=2" -H 'Authorization: Bearer <token>'
```
```jsonc
{
  "items": [
    { "id": "c_0317", "cardName": "FA/PIKACHU V", "priceCents": 99127 /* rest of the Card */ }
    // 1 more card
  ],
  "nextCursor": "eyJzb3J0VmFsdWUiOiI3MzgwMSIsImlkIjoiY18xNzUwIn0"
}
```

**`view=tile`** is for the binder's grid. An item then has only `id`, `cardName`, `rarity`, `thumbUrl` and `owned`, and the response also has `counts`:

| Response field | Type | Source | Meaning |
|---|---|---|---|
| `items[].owned` | boolean | added | Does the signed-in user own this card? |
| `counts.matching` | number | added | Cards that match `q` and `filter`, on all pages together |
| `counts.owned` | number | added | Every card the user owns, whatever the search |
| `counts.total` | number | added | Every card there is |

```bash
curl "$API/cards?view=tile&filter=owned&sort=acquired&order=desc&limit=60" -H 'Authorization: Bearer <token>'
```
```jsonc
{
  "items": [
    { "id": "c_0228", "cardName": "FA/PIKACHU V", "rarity": "holo", "thumbUrl": "https://.../thumb/c_0228.webp", "owned": true }
    // up to 59 more tiles
  ],
  "nextCursor": null,
  "counts": { "matching": 1, "owned": 1, "total": 1993 }
}
```

### GET /catalogue

Returns every card at once. This route is our addition. **The app does not call it:** the Binder uses `GET /cards`, and offline it shows the first page of each filter that it saved. No parameters.

| Response field | Type | Source | Meaning |
|---|---|---|---|
| `version` | string | added | Changes when any card in `items` changes |
| `items` | array | added | Every Card, sorted by id, without `story` and `priceHistory` |

```bash
curl $API/catalogue -H 'Authorization: Bearer <token>'
```
```jsonc
{
  "version": "825d5defb8cd78af...",
  "items": [
    { "id": "c_0001", "cardName": "SHURA", "rarity": "common" /* rest of the card */ }
    // 1992 more cards
  ]
}
```

## collection

### GET /collection

Returns the cards the user owns, newest day first. No parameters.

| Response field | Type | Source | Meaning |
|---|---|---|---|
| `cardIds` | string[] | contract | The ids of the owned cards |
| `items` | array | added | `{ cardId, acquiredDay }`, in the same order |

```bash
curl $API/collection -H 'Authorization: Bearer <token>'
```
```json
{
  "cardIds": ["c_0228"],
  "items": [{ "cardId": "c_0228", "acquiredDay": "2026-12-22" }]
}
```

## daily

### GET /daily

Returns today's 8 cards. The server also notes that this user downloaded them. Without that note, a day cannot be finished. No parameters.

| Response field | Type | Source | Meaning |
|---|---|---|---|
| `day` | string | contract | The user's current day |
| `cards` | Card[] | contract | Today's 8 cards, in order. The same on every call |
| `completed` | boolean | contract | Is today finished? |
| `reward` | Card or null | added | Today's reward card, once today is finished |
| `config` | object | added | `cardsPerDay`, `rarities`, and the rarity for each swipe direction |
| `serverTime` | string | added | Same as in **Me** |

```bash
curl $API/daily -H 'Authorization: Bearer <token>'
```
```jsonc
{
  "day": "2026-12-22",
  "cards": [
    { "id": "c_1149", "cardName": "SHIRAHOSHI", "rarity": "common" /* rest of the Card */ }
    // 7 more cards
  ],
  "completed": false,
  "reward": null,
  "config": {
    "cardsPerDay": 8,
    "rarities": ["common", "rare", "holo"],
    "directions": { "left": "common", "right": "rare", "up": "holo" }
  },
  "serverTime": "2026-12-22T11:33:58.951Z"
}
```

### POST /daily/complete

Finishes a day. The server picks the reward card, then saves the day and the card together or not at all. Wrong guesses do not matter: finishing all 8 is what counts.

| Request field | Type | Required | Rules |
|---|---|---|---|
| `day` | string | yes | A real date, `YYYY-MM-DD`. The user's day at the 8th swipe, as the phone knows it. See [The day of a finish](#the-day-of-a-finish) |
| `requestId` | string | yes | 1 to 100 characters. New for each finish, the same for each retry |
| `completedAt` | string | yes | ISO 8601 time of the 8th swipe. Saved, but not used for any decision |
| `answers` | array | yes | Exactly 8 `{ cardId, guess }`, in the order of the cards. `guess` is `common`, `rare` or `holo` |

| Response field | Type | Source | Meaning |
|---|---|---|---|
| `reward` | Card or null | contract | The new card. Null is our addition: the user already owns every card with a working image |
| `streak` | number | contract | The streak as of today, also when an older day was finished |
| `alreadyCompleted` | boolean | contract | `true` when the day was finished before this call |

The checks run in this order, and the first one that fails is returned:

1. Is the request valid? `invalid_request`
2. Was this `requestId` saved before? Same day: the saved reward. Other day: `request_id_reused`
3. Is the day allowed? `day_in_future`
4. Is the day already finished? The saved reward
5. Are these the cards of this day, or of the day before? `cards_mismatch`
6. Were the cards downloaded, and not used before? `not_issued`, `deck_already_used`

```bash
curl -X POST $API/daily/complete -H 'Authorization: Bearer <token>' \
  -H 'Content-Type: application/json' -d '{
    "day": "2026-12-22",
    "requestId": "529fad41-e7b7-4a5a-9719-af84fc351212",
    "completedAt": "2026-12-22T11:33:58.629Z",
    "answers": [
      { "cardId": "c_1149", "guess": "common" }, { "cardId": "c_0488", "guess": "common" },
      { "cardId": "c_1894", "guess": "common" }, { "cardId": "c_1249", "guess": "common" },
      { "cardId": "c_1542", "guess": "common" }, { "cardId": "c_1052", "guess": "common" },
      { "cardId": "c_1102", "guess": "common" }, { "cardId": "c_0340", "guess": "holo" }
    ]
  }'
```
```jsonc
{
  "reward": { "id": "c_0228", "cardName": "BUIZEL", "rarity": "common" /* rest of the Card */ },
  "streak": 1,
  "alreadyCompleted": false
}
```

## debug

For testing only. These routes are our addition and exist only when the server has `DEBUG_TOOLS=1`. They change only the signed-in user. All three return **Me**.

### POST /debug/time

Moves this user's clock one day forward or back. Call it again to move further.

| Request field | Type | Required | Rules |
|---|---|---|---|
| `deltaDays` | number | yes | `1` or `-1` |

Errors: `invalid_request`, `not_found`.

```bash
curl -X POST $API/debug/time -H 'Authorization: Bearer <token>' \
  -H 'Content-Type: application/json' -d '{"deltaDays":1}'
```
```jsonc
{ "today": "2026-12-23", "todayCompleted": false, "streak": 1, "debugOffsetDays": 1 /* rest of Me */ }
```

### POST /debug/reset-today

Deletes today's finish and its reward card. Today can then be finished again. No body. Errors: `not_found`.

```bash
curl -X POST $API/debug/reset-today -H 'Authorization: Bearer <token>'
```
```jsonc
{ "today": "2026-12-22", "todayCompleted": false, "streak": 0, "lastCompletedDay": null /* rest of Me */ }
```

### POST /debug/reset-account

Deletes the user's finished days, cards and download notes, and moves the clock back to normal. A test account then gets its starting state again. `onboarded` becomes `false`, except for the test accounts `today`, `done`, `missed` and `collector`, which start with `true`. No body. Errors: `not_found`.

```bash
curl -X POST $API/debug/reset-account -H 'Authorization: Bearer <token>'
```
```jsonc
{ "today": "2026-12-22", "streak": 0, "bestStreak": 0, "debugOffsetDays": 0, "onboarded": false /* rest of Me */ }
```

## health

### GET /health

Runs a small database query to check that everything works. Our addition. No parameters. The response is `ok: true`.

```bash
curl $API/health
```
```json
{ "ok": true }
```

## How a day works

1. The app calls `POST /auth/login` with the phone's timezone and saves the token.
2. `GET /me` gives the user's day and streak. A 401 for the current token signs the user out: there is no refresh token.
3. `GET /daily` gives today's cards. The app saves them, so today can be played offline.
4. The user swipes 8 cards. The phone checks each guess against `rarity`. No server call.
5. After the 8th swipe the app makes a `requestId`, saves the finish on the phone, and calls `POST /daily/complete`.
6. The app shows the reward and the streak from the response. `GET /collection` now has the new card.
7. **Retry:** if the answer is lost, send the same body again. The same reward comes back with `alreadyCompleted: true`, and no second card is added.
8. **Two phones:** the second finish for the same day also gets the first reward.
9. **Offline:** keep the finish on the phone and send it later. There is no time limit: it counts for its own day. The reward is picked when it arrives. The cards of the next day need internet. Remove the saved finish only when the answer has the `streak`: a Wi-Fi login page can also answer with 200.
10. **Midnight:** the day is the one at the 8th swipe. Start at 11:55 pm, finish at 12:03 am: send the new day with yesterday's cards. The server accepts this.
11. Those cards are then used up. They cannot also finish yesterday.

## The day of a finish

- **What the phone sends:** the phone keeps the difference between its own clock and the last `serverTime`. So a wrong clock gives the right day. It sends the day of the 8th swipe, and never a day before the day of the cards.
- **What the server accepts:** a day that has started for the user, with the cards of that day or of the day before. The cards must have been downloaded, and they can finish only one day.
- **When the day is in the future:** the server answers `day_in_future`. If the phone's timezone has changed, the app sends it first and tries again. Otherwise it sends the same finish again with the day of the cards.

The phone's clock matters only when it is changed while the phone is offline. Two limits are known:

- **Clock set back:** the phone has the cards of one day only. So this can finish a missed day only if it is the last day that was downloaded, and it was not played.
- **Clock set forward by a day:** this works only in a challenge that is already open, because the phone has no cards for the next day. Sent before the real next day, the finish is refused and then counts for the day of the cards. Sent later, it counts for the next day. The cards are then used up, so nothing is gained.

## Rules the server enforces

| Rule | Detail |
|---|---|
| Day | The server's clock in the user's timezone. For a finish, the phone sends the day and the server checks it: see [The day of a finish](#the-day-of-a-finish) |
| Future | A day that has not started is refused |
| One finish per day | One finished day and one reward per user per day, even with parallel calls |
| Cards | 8 per day (`CARDS_PER_DAY`), fixed for each user and day. One set can finish only one day |
| Late finish allowed | At any time, but only with downloaded cards |
| Timezone | A change never brings an earlier day back |
| Reward | A card the user does not own, with a working image |
| Streak | Days finished in a row, counted from the saved days, ending today or yesterday. A missed day ends it, even after a timezone change |
| Travel | One skipped day is allowed if the later finish was still on the next day in the timezone of the finish before it. Example: Los Angeles on Monday, then Tokyo on Wednesday |
| Late finish | A finish that arrives late counts for its own day, so it can repair the streak |
| Session | A token lasts 30 days (`SESSION_DAYS`) |

## Test accounts

The password is `pullday123` for all five. The first login of a new day puts the account back to this state, based on today's date, unless a challenge was finished on it that day. `POST /debug/reset-account` does it at any time.

**Two phones with one test account:** this reset also removes the note of the downloaded cards. If the other phone already had its cards, its finish is then refused with `not_issued`. That phone then loads today's cards again, and the challenge can be done again.

| Email | Streak | Best | Today done | Cards | Shows |
|---|---|---|---|---|---|
| `new@pullday.test` | 0 | 0 | no | 0 | A new user |
| `today@pullday.test` | 12 | 12 | no | 12 | A streak waiting for today |
| `done@pullday.test` | 30 | 30 | yes | 30 | Today already finished |
| `missed@pullday.test` | 0 | 40 | no | 40 | A broken streak: yesterday was missed |
| `collector@pullday.test` | 0 | 0 | no | 300 | A big collection, for testing the grid |
