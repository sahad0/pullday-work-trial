# Pullday plan

Status: Day 1 is planned and not started. Nothing below is built yet.

## What we are building

Pullday is a daily-habit card app. Each day the user swipes 8 cards, gets one new card, and grows a streak. The starter decides everything on the phone. We move every decision of value to a real server, then rebuild the app on top of it.

## How we work

- Decisions are made in the main session and written in `DECISIONS.md`.
- Tasks and code are done by sub-agents (Opus), one clear task each.
- Small commits. The starter is the first commit, untouched.

## Day 1: the backend (today)

### What gets built

1. Supabase project: database, API, image storage.
2. Tables: users, logins, cards, finished days, owned cards, challenge downloads.
3. The 1,993 cards loaded from `data/data.sql`.
4. Image script: two small versions of every card image, plus a blur placeholder. Broken images are marked.
5. All routes below.
6. Automatic tests for every case below.
7. The five test accounts.
8. Deployed and reachable from the internet, with a daily ping so the free project is not paused.
9. `backend/README.md`: run and deploy from a fresh clone.

### Routes

| Area | Routes |
|---|---|
| Login | `POST /auth/signup`, `POST /auth/login`, `POST /auth/logout` |
| User | `GET /me`, `PUT /me/timezone` |
| Cards | `GET /cards`, `GET /cards/:id`, `GET /catalogue` (light list of all cards) |
| Collection | `GET /collection` |
| Daily | `GET /daily` (today and tomorrow), `POST /daily/complete` |
| Developer | `POST /debug/time`, `POST /debug/reset-today`, `POST /debug/reset-account` |
| Health | `GET /health` |

### Rules the server enforces

- **Day:** the user's local day, taken from the moment of the 8th swipe.
- **Cards:** the same 8 cards for one user on one day, every time they ask.
- **Finish:** one per user per day. The finish, the streak step and the reward card are saved together or not at all.
- **Retry:** the same request sent again returns the first result.
- **Reward:** one card the user does not own, never one with a known missing image.
- **Streak:** worked out from finished days.
- **Clock:** the server's clock decides. The phone's clock is not trusted.
- **Offline:** a finish can arrive up to 2 days late, only for a day whose cards that user downloaded.
- **Timezone:** the day never goes backwards. A streak survives travel if under 48 real hours passed.

### Cases the tests cover

- The same finish sent twice, and from two phones at the same moment.
- Response lost, app retries.
- A day in the future. A day more than 2 days old.
- A day whose cards were never downloaded.
- Wrong cards, or not exactly 8 answers.
- 11:55 pm start, 12:03 am finish.
- Timezone changed to repeat a day or to stretch it.
- One user asking for another user's data.
- The five test accounts in the right state, in any timezone.
- The day moved forward and back from the developer tools.
- Card data in the exact shape of `api/contract.ts`.

### Day 1 is done when

- Every test passes against the deployed server.
- All five test accounts log in and show the right state.
- `DECISIONS.md` matches what was built.

## Days 2 to 5

| Day | Title | Covers |
|---|---|---|
| 2 | App foundation and collection | Measure the starter first. Login, data saved on the phone, sync, collection grid, search and sort, image handling. |
| 3 | The daily loop | Swipe challenge, reveal, streak, offline and kill recovery, developer menu, reminder notification. |
| 4 | Design and animation | The designs, motion, loading / empty / error / offline states, accessibility, large fonts, reduced motion. |
| 5 | Proof and hand-in | Performance script, after numbers, 5-minute run, emulator check, APK, documents, screen recording. |
| Any | Requirement change | Their mid-trial change, when it arrives. |

## Needed before Day 1 starts

1. Supabase: logged in, in the browser the agent can use.
2. The name and email to use for git commits.
