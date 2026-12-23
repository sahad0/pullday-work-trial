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
- [x] Every response matches `src/api/contract.ts`, including `grade` as a number and `priceHistory` with `priceCents`.

**Test accounts**
- [x] `new`: nothing done.
- [x] `today`: streak 12, today not done, 12 cards.
- [x] `done`: streak 30, today done, 30 cards.
- [x] `missed`: streak 0, best 40, 40 cards.
- [x] `collector`: 300 cards, no streak, today not done.
- [x] Each is back to this state after being used and signed in again.

## Days 2 to 5

| Phase | Day | Title | Covers |
|---|---|---|---|
| 1 | 2 | Foundation | Packages, folders, theme, text, scaling, fonts, shared components, API layer, login, navigation. |
| 2 | 3 | Features | Collection with search and sort, swipe challenge, reveal, streak, offline and kill recovery, developer menu, reminder notification. |
| 3 | 4 | Polish and measurement | Animation, loading / empty / error / offline states, accessibility, largest font, reduced motion. Measure the starter (release build of the first commit) and our build with one script, then fix what the numbers show. |
| 4 | 5 | Proof and hand-in | After numbers, emulator check, APK, documents, screen recording. |
| Any | Any | Requirement change | Their mid-trial change, when it arrives. |

Each phase gets its own checklist and test list in this file before its work starts.

### Things in the brief that are easy to miss

- The starter is measured from its own commit (`8e0f1db`), in Phase 3, and the starter's test IDs must stay the same, so one script drives both builds.
- Numbers come from release builds. The reviewers use an emulator with 2 cores and 2 GB RAM, so heavy effects (blur, Skia, big shadows) are a risk.
- `KNOWN_ISSUES.md` lists six tester complaints. Each one needs a found cause, a fix and a proof.
- Nothing may clip at the largest font size, so font scaling stays on and no text sits in a fixed height.
- The developer menu must be reachable in the release APK.
- `app.json` allows rotation and follows the system dark mode. Both need a decision.
- Native code that is not needed earns nothing.
- No real app names or logos. The feel can be playful, but no other app's mascot, name or look.
- Small, frequent commits.

## Phase 1: foundation (Day 2)

### Decisions

- **Server data:** TanStack Query with Axios. One Axios client adds the token and turns server errors into one error shape.
- **Saved on the phone:** MMKV for app data, SecureStore for the login token.
- **Lists and images:** FlashList and expo-image.
- **Motion:** Gesture Handler and Reanimated.
- **Keyboard:** react-native-keyboard-controller, used once inside `Screen`.
- **Scaling:** React Native sizes are already independent of pixel density. One small `scale()` helper adjusts sizes by screen width, with a limit so tablets do not blow up. System font scaling stays on.
- **Text:** one `AppText` component. Variants (`display`, `title`, `body`, `label`, `caption`) and weights live in one typography file. A font change is one file.
- **Colours:** components use names (`background`, `surface`, `textPrimary`, `primary`, `danger`), never hex values. One light palette now. Dark mode later is a second palette.
- **Folders:**

```
src/
  app/          routes only, thin
  features/     auth, daily, reveal, collection, card, dev-menu
  components/   shared UI: AppText, Button, Screen, ...
  theme/        colors, typography, spacing, radius
  api/          client, contract, query keys
  utils/        scale, storage, day, format
```

### Checklist

| # | Step | Passes when | Done |
|---|---|---|---|
| 2 | Packages installed | `npx expo install --check` is clean, `expo-doctor` is clean | [x] |
| 3 | Development build | The app opens on the emulator (done) and on the phone (not yet) | [ ] |
| 4 | Folders moved to `src/` | Typecheck clean, every old screen still opens, test IDs unchanged | [x] |
| 5 | Theme | Colours, spacing, radius and type in one place; no hex value in a screen | [x] |
| 6 | Fonts | Loaded before the splash screen hides; no flash of the system font | [x] |
| 7 | `AppText` and scaling | Looks right at 360 dp and 412 dp wide, and at the largest font size | [x] |
| 8 | Shared components | Button, Screen, Icon button, with press feedback and 48 dp touch targets | [x] |
| 9 | API layer | Axios client, token, errors, query client; `/health` and `/me` work | [x] |
| 10 | Login | Sign in, wrong password, no network, token kept after the app is killed, sign out | [x] |
| 11 | Navigation shell | Tabs and login gate; no flash of the wrong screen on a cold start | [x] |

## Phase 2: screens (Day 3)

### Decisions

- **One screen at a time.** Each screen is built by one agent, checked on the emulator against the design, reviewed, then committed.
- **Local data first.** While the screens are built, data comes from `src/api/localServer.ts`, which reads `data/cards.json` and keeps its state in MMKV. It returns the same shapes as the real server. Screens never call it directly: they use hooks (`useDaily`, `useCollection`, `useCard`, ...), so the switch to the real server changes only the inside of those hooks. The hand-in build must use the real server; the local file is deleted then.
- **Routes stay thin.** Every file in `src/app` is a route, as expo-router expects. It only re-exports the screen from its feature folder, so a feature's screen, components and hooks stay together.
- **Swipe progress is saved on the phone** after every swipe (MMKV). This part is real, not a stand-in.

### Checklist

| # | Screen | Passes when | Done |
|---|---|---|---|
| 1 | Local data layer and hooks | Typecheck clean; hooks return the contract shapes | [ ] |
| 2 | Today | First time, returning, resume, missed and completed states match the design; nothing clips at the largest font | [ ] |
| 3 | Challenge | Card follows the finger, flick speed counts, can be caught and reversed, direction shown before release, buttons grade without swiping, a card is never graded twice, progress survives an app kill | [ ] |
| 4 | Reveal | Reveal moment, card responds to touch, reduced motion respected, saved once | [ ] |
| 5 | Binder | 1,993 cards in a FlashList, search, sort, All / Owned / Missing, placeholder for failed images, smooth when flung | [ ] |
| 6 | Card details | Looks right and opens fast | [ ] |
| 7 | Switch to the real server | Hooks call the hosted API; local file deleted; all five test accounts work | [ ] |
| 8 | Developer menu | Move day, server URL, reset today, block JS for 2 s; reachable in the release build | [ ] |
| 9 | Reminder notification | Scheduled, cancelled when today is done, permission refusal handled | [ ] |
