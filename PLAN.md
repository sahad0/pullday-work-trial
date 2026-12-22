# Pullday plan

Status: Day 1 backend is built, deployed and tested. The daily ping (step 15) is still open. A box is ticked only after the check next to it has passed.

## What we are building

Pullday is a daily-habit card app. Each day the user swipes 8 cards, gets one new card, and grows a streak. The starter decides everything on the phone. We move every decision of value to a real server, then rebuild the app on top of it.

## How we work

- Decisions are written in `DECISIONS.md`, with the reason.
- The exact build reference is `backend/SPEC.md`. Code follows the spec; if the spec is wrong, the spec is changed first.
- A piece of work is committed when it is built, tested and reviewed. One clean commit per piece.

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

Automatic tests in `backend/test`, run with `npm test` against the deployed server. All pass. The suite also has extra cases beyond this list.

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
- [x] The same is true when the server has not seen the new day before the switch.
- [x] Missing a day resets the streak, even if the timezone changed afterwards.
- [x] A traveller whose calendar skips a day keeps the streak.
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

## Days 2 to 5

| Day | Title | Covers |
|---|---|---|
| 2 | App foundation and collection | Measure the starter first. Login, data saved on the phone, sync, collection grid, search and sort, image handling. |
| 3 | The daily loop | Swipe challenge, reveal, streak, offline and kill recovery, developer menu, reminder notification. |
| 4 | Design and animation | The designs, motion, loading / empty / error / offline states, accessibility, large fonts, reduced motion. |
| 5 | Proof and hand-in | Performance script, after numbers, 5-minute run, emulator check, APK, documents, screen recording. |
| Any | Requirement change | Their mid-trial change, when it arrives. |

Each day gets its own checklist and test list in this file before its work starts.
