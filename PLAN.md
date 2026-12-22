# Pullday plan

Status: Day 1 backend is built, deployed and tested. The daily ping (step 15) is still open. A box is ticked only after the check next to it has passed.

## What we are building

Pullday is a daily-habit card app. Each day the user swipes 8 cards, gets one new card, and grows a streak. The starter decides everything on the phone. We move every decision of value to a real server, then rebuild the app on top of it.

## How we work

- Decisions are made in the main session and written in `DECISIONS.md`.
- The exact build reference is `backend/SPEC.md`. Code follows the spec; if the spec is wrong, the spec is changed first.
- Tasks and code are done by sub-agents (Opus), one clear task each.
- A feature is committed once, when it is finished and its checks pass. Nothing is pushed until asked.

## Day 1: the backend

### Checklist

| # | Step | Passes when | Done |
|---|---|---|---|
| 1 | Starter committed untouched as the first commit | `git log` shows it first, 33 files | [x] |
| 2 | Supabase project created (free plan, Mumbai) | Dashboard shows it healthy | [x] |
| 3 | Hosting proven before building on it | Deploy without Docker, our own login reaches our code, a database transaction commits and rolls back, 10 parallel inserts leave one row | [x] |
| 4 | Tables created | `npm run setup` runs clean on an empty database, twice | [x] |
| 5 | Cards loaded | 1,993 rows; one card read back matches `data/cards.json` | [x] |
| 6 | Login routes | Sign up, log in, log out, wrong password, repeated email | [x] |
| 7 | User routes | `GET /me` and timezone change return the contract shape | [x] |
| 8 | Card routes | Search, each sort both ways, paging through all 1,993 with no repeat or gap, single card, catalogue | [x] |
| 9 | Daily routes | Same 8 cards on every call for one user and day; tomorrow included | [x] |
| 10 | Complete route | Every case in the test list below | [x] |
| 11 | Developer routes | Day moves forward and back; reset today; reset account | [x] |
| 12 | Test accounts | All five log in and show the right state, in three different timezones | [x] |
| 13 | Images | Small versions in storage for every working image; the broken ones marked | [x] |
| 14 | Deployed | Every test passes against the public URL | [x] |
| 15 | Daily ping | The project is touched once a day without us | [ ] |
| 16 | Documents | `DECISIONS.md` matches what was built; `backend/README.md` written (not yet tried from a fresh clone) | [x] |
| 17 | Committed | One clean commit per finished feature | [x] |

### Test list

Automatic tests in `backend/test`, run with `npm test` against the deployed server. All pass (103 tests, which include extra cases beyond this list).

**Finish once**
- [x] The same finish sent twice returns the same card and adds none.
- [x] Ten finishes for one day sent at the same moment leave one finished day and one card.
- [x] A finish with a new request ID for a finished day returns the first result.
- [x] A request ID reused for a different day is refused.

**Day and clock**
- [x] A day in the future is refused.
- [x] A day more than 2 days old is refused.
- [x] A day 1 and 2 days old is accepted when its cards were downloaded.
- [x] A day whose cards were never downloaded is refused.
- [x] Yesterday's cards finished today count for today (11:55 pm start, 12:03 am finish).
- [x] The same set of cards cannot be used to finish two days.

**Answers**
- [x] Wrong cards, cards in the wrong order, 7 answers and 9 answers are refused.
- [x] An unknown rarity is refused.

**Streak**
- [x] Finishing day after day adds one each time.
- [x] Missing a day shows 0, and the next finish shows 1.
- [x] Moving the day forward then back shows the same streak as before.
- [x] A late finish for yesterday repairs the streak for today.

**Timezone**
- [x] Switching to a timezone where it is still yesterday does not bring yesterday back.
- [x] A streak survives a timezone change inside 48 hours.
- [x] An unknown timezone name is refused.
- [x] `Asia/Calcutta`, the old name some phones report, is accepted.

**Reward and collection**
- [x] The reward is a card the user did not own.
- [x] The reward never has a known missing image.
- [x] The collection grows by exactly one per finished day.

**Safety**
- [x] No token, a wrong token and a logged-out token are refused.
- [x] One user cannot read or finish for another user.
- [x] Search text with `%`, `_` and quotes returns normal results.
- [x] Developer routes are refused when the server switch is off.
- [x] Tables cannot be read through Supabase's own API with the public key.

**Shape**
- [x] Every response matches `api/contract.ts`, including `grade` as a number and `priceHistory` with `priceCents`.

**Test accounts**
- [x] `new`: nothing done.
- [x] `today`: streak 12, today not done, 12 cards.
- [x] `done`: streak 30, today done, 30 cards.
- [x] `missed`: streak 0, best 40, 40 cards.
- [x] `collector`: 300 cards, no streak, today not done.
- [x] Each is back to this state after being used and signed in again.

### Sub-agent log

Every task handed to a sub-agent, and what came back. A result is trusted only after the check in the checklist passes.

| # | Task | Status | Result |
|---|---|---|---|
| 1 | Research: can a re-swipe after a wipe be prevented | Done | No reliable phone storage survives a wipe. Decision 2 in `DECISIONS.md`. |
| 2 | Open Supabase sign-in in the browser | Done | Signed in by hand. |
| 3 | Create the Supabase project and save its details | Done | Project `pullday-test`, Mumbai, free plan. Details in `backend/.env.local` (not in git). |
| 4 | Prove the hosting works (checklist step 3) | Done | All 9 checks passed on the free project. Response time 30 to 160 ms, about 0.6 s after idle. |
| 5 | Build the backend from `backend/SPEC.md` (steps 4 to 12, 14) | Done | Deployed. Builder's own checks pass on every route. Then simplified to one `db/schema.sql` and one `npm run setup`. Independent tests still to run. |
| 6 | Write and run the test list against the deployed server | Done | 103 tests written. Every line of the test list passed. 2 extra tests failed: the login limit could be bypassed by parallel requests, and a token without `Bearer` was accepted. |
| 8 | Fix the 2 failures, plus login timing that revealed which emails have accounts | Done | All three fixed and deployed. 103 of 103 tests pass, two runs in a row. |
| 9 | Write `backend/API.md` from the deployed code | Done | Every route, with fields, errors and a real example from the hosted server. |
| 10 | Keep the given `cards` table exactly as given; move image fields to `card_images` | Done | Hosted `cards` matches `data/schema.sql` column for column. 103 of 103 tests pass. |
| 11 | Independent review of the plan, decisions and backend (Fable) | Running | |
| 7 | Image script: small versions of every card image (step 13) | Done | 1,966 cards have small versions. 27 are marked broken (not 71 as first counted: 44 of those load, as stock photos). 830 MB of the 1 GB storage used. |

## Days 2 to 5

| Day | Title | Covers |
|---|---|---|
| 2 | App foundation and collection | Measure the starter first. Login, data saved on the phone, sync, collection grid, search and sort, image handling. |
| 3 | The daily loop | Swipe challenge, reveal, streak, offline and kill recovery, developer menu, reminder notification. |
| 4 | Design and animation | The designs, motion, loading / empty / error / offline states, accessibility, large fonts, reduced motion. |
| 5 | Proof and hand-in | Performance script, after numbers, 5-minute run, emulator check, APK, documents, screen recording. |
| Any | Requirement change | Their mid-trial change, when it arrives. |

Each day gets its own checklist and test list in this file before its work starts.
