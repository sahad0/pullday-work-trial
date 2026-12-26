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
| 9 | Daily routes | Same 8 cards on every call for one user and day; only today's cards are sent | [x] |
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
- [x] A day 1, 2, 5 and 30 days old is accepted when its cards were downloaded.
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
- [x] Each keeps what was done on the same day, and is back to this state at the first sign-in of a new day, unless a challenge was finished that day.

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
- **Keyboard:** react-native-keyboard-controller, used inside `Screen`, and by the sign-in form, which measures the keyboard.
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
| 3 | Development build | The app opens on the emulator (done) and on the phone (not yet: only the release build was used there) | [ ] |
| 4 | Folders moved to `src/` | Typecheck clean, every old screen still opens, test IDs unchanged | [x] |
| 5 | Theme | Colours, spacing, radius and type in one place; no hex value in a screen | [x] |
| 6 | Fonts | Built into the app with the `expo-font` plugin; no flash of the system font | [x] |
| 7 | `AppText` and scaling | Looks right at 360 dp and 412 dp wide, and at the largest font size | [x] |
| 8 | Shared components | Button, Screen, Icon button, with press feedback and 48 dp touch targets | [x] |
| 9 | API layer | Axios client, token, errors, query client; `/health` and `/me` work | [x] |
| 10 | Login | Sign in, wrong password, no network, token kept after the app is killed, sign out | [x] |
| 11 | Navigation shell | Tabs and login gate; no flash of the wrong screen on a cold start | [x] |

## Phase 2: screens (Day 3)

### Decisions

- **One screen at a time.** Each screen is built by one agent, checked on the emulator against the design, reviewed, then committed.
- **Local data first, now replaced.** The screens were built on a local stand-in behind hooks (`useDaily`, `useCollection`, `useCard`, ...). The stand-in is deleted: the hooks call the hosted server. The caching times are in `src/api/cacheTimes.ts`.
- **Routes stay thin.** Every file in `src/app` is a route, as expo-router expects. It only re-exports the screen from its feature folder, so a feature's screen, components and hooks stay together.
- **Swipe progress is saved on the phone** after every swipe (MMKV). This part is real, not a stand-in.

### Checklist

| # | Screen | Passes when | Done |
|---|---|---|---|
| 1 | Local data layer and hooks | Replaced by step 7 | [x] |
| 2 | Today | First time, returning, resume, missed and completed states match the design; nothing clips at the largest font | [ ] |
| 3 | Challenge | Card follows the finger, flick speed counts, can be caught and reversed, direction shown before release, buttons grade without swiping, a card is never graded twice, progress survives an app kill | [ ] |
| 4 | Reveal | Reveal moment, card responds to touch, reduced motion respected, saved once | [ ] |
| 5 | Binder | 1,993 cards in a FlashList, search, sort, All / Owned / Missing, placeholder for failed images, smooth when flung | [ ] |
| 6 | Card details | Looks right and opens fast | [ ] |
| 7 | Switch to the real server | Hooks call the hosted API and the local file is deleted (done); all five test accounts work on a device (not yet) | [ ] |
| 7b | Offline and finishing a day | On a device: finish offline, kill the app at each point, airplane mode during the request, finish after midnight. Each counts once (not yet) | [ ] |
| 8 | Developer menu | Move day, server URL, reset today, block JS for 2 s; opens from Settings, with `pullday-test://dev-menu` or by holding the word "pullday" on sign-in, also in the release build | [x] |
| 9 | Reminder notification and Settings sheet | Scheduled, cancelled when today is done or on signing out, tap opens Today, permission refusal handled, still there after a restart of the phone | [x] |

## Review findings

From the independent review of the server and offline code, 24 Dec 2026. This table is the running list: it is updated every day. M = must fix, S = should fix, N = small. "Tested in code" means a small test script on the computer, not the app on a phone.

| Id | What it is | Status | How it was checked, or why later |
|---|---|---|---|
| M1 | A day finished offline after flying east was refused and lost | Fixed, 24 Dec 2026 | Seen on the emulator: New York to India in airplane mode, finish, reconnect. The first fix was changed later the same day, see F1 |
| M2 | Setting the phone's clock back while offline can rescue a missed day. The documents said it could not | Text fixed, 24 Dec 2026. The gap is left as is | It is the cost of offline play: `DECISIONS.md`, section 4 |
| M3 | The temporary A/B switch is still in the app, and the developer menu was missing | Fixed, 24 Dec 2026 | The owner picked the looks and the switch was removed. The developer menu exists, as its own piece of work with its own checks |
| S1 | An expired login deleted the card not revealed yet and the half-done swipes | Fixed, 24 Dec 2026 | Seen on the emulator: killed during the reveal, login refused, signed in again. The card was still waiting. Half-done swipes: tested in code |
| S2 | Today could offer a finished day again after signing back in | Fixed, 24 Dec 2026 | Tested in code. On the emulator, a normal finish asks for no extra `/daily`. Every finish still asks for `/collection` again |
| S3 | A day finished on another phone looked half updated | Fixed, 24 Dec 2026 | Seen on the emulator, with the phone put back to its state from before the finish |
| S4 | The challenge screen is blank when midnight passes offline and the new cards are not on the phone | Fixed, 24 Dec 2026 | Seen on the emulator in airplane mode: with no cards on the phone the screen says so and offers "Back to Today". Changed later: an open challenge can still be finished on the day after its cards. When its cards are more than one day old, it is closed |
| S5 | Today always said "when you're back online", also after a server error | Fixed, 24 Dec 2026 | Both texts seen on the emulator |
| S6 | After a change of user, a second waiting day could be sent with the new user's login | Fixed, 24 Dec 2026 | Tested in code |
| S7 | Setting the phone's clock back could stop the app from asking for the streak | Fixed, 24 Dec 2026, in two parts | After a restart: tested in code. With the app still open: F4 |
| N1 | Old starter API file, not used | Removed, 24 Dec 2026 | Nothing used it |
| N2 | `README.md` was out of date | Fixed, 24 Dec 2026 | Read again |
| N3 | An answer that arrives after signing out left a small file | Fixed, 24 Dec 2026, completed with F2 | Tested in code |
| N4 | Signing out offline does not end the login on the server | Left as is | The login is deleted from the phone and ends by itself after 30 days. Sending it later means keeping it on the phone after signing out |
| N5 | An unknown refusal (4xx) of one finished day also holds back newer days | Open | The day stays saved and is tried again, and it never gets too old. The next pull is held back until the day is sent and its card is revealed. We know no real case where a refusal like this stays. Skipping one needs a rule for how often to try again |
| N6 | App killed after midnight in a half-sorted challenge: the sorted cards are not offered again | Open | It belongs to the same screen as S4. The new day can be played as normal |
| N7 | A finish by a user who owns every card does not mark the day in the week row | Open | The week row counts won cards, and here no card is won. It needs the server to send the finished days. Very rare: 1,993 cards |
| N8 | The developer actions deleted finished days that still wait | Fixed, 24 Dec 2026, with the developer menu | Waiting days are sent first. Only the two resets still delete them, if sending failed. Read in the code, not tested by this work |
| N9 | `DEBUG_TOOLS` must be off for real users | Open | The testers need it now. Switch it off on the server before a real launch |
| N10 | Demo trap: signing in a seed account on a second phone can reset it for the first phone too | Left as is | It now happens only at the first sign-in of a day, and not when a challenge was finished that day. It keeps the test accounts right every day |
| N11 | When the timezone changed while the app was open, Today kept the old day until a restart | Fixed, 24 Dec 2026 | Seen on the emulator: New York to Tokyo with the app open, the engine's `getDate()` still said 23 and Today showed Dec 24. `src/utils/day.ts` now asks for the day in the phone's timezone by name |
| F1 | From the second review: the first fix of M1 sent the timezone before the finish. A day finished before a flight was then refused as too old, or lost its streak | Fixed, 24 Dec 2026 | Finishes go first now, and the timezone when the server needs it. Tested in code with the real streak code of the server. Seen on the emulator: one day finished in New York and the next after flying east, both offline. Both counted, streak 2. This cannot happen any more: the phone now holds one day of cards |
| F2 | A login that ended while a finish was on its way: the card was won but never revealed | Fixed, 24 Dec 2026 | The finish stays and is sent again after signing in. Tested in code |
| F3 | An answer for the won cards, the binder or the day that was already on its way could hide the new state | Fixed, 24 Dec 2026 | It is cancelled and asked again. Tested in code |
| F4 | With the app open, a clock set back stopped `/me` until the clock caught up | Fixed, 24 Dec 2026 | Seen on the emulator: clock 3 hours back, one `/me` when the app is opened again. The test also showed that Android kept old answers and gave one back, so requests now say `no-store` |
| F5 | Signing in sends the timezone before the finished days. After an expired login and a flight, an old day is judged with the new timezone | Open | It needs both at once, so it is rare. A fix must first sign in without a timezone |
| F6 | A timezone name the JavaScript engine does not know could crash Today | Fixed, 24 Dec 2026 | The app then uses the engine's own timezone. Tested in code |
| F7 | A late answer for one user could cancel the first requests of the next user | Fixed, 24 Dec 2026 | The app checks who is signed in before it cancels anything. Tested in code |
| F8 | The server does not say `no-store` on its answers | Open, later | The app already asks for it, which covers Android. The header from the server is the complete fix and matters for iOS. It is a server change |
| L1 | The big flame moves all the time, so Today is redrawn all the time (43-70% of one core in the development build) | Open, not changed | Today was not measured on its own in the release build. Idea: one breath, then a rest. `withDelay` is not a free rest, it still runs every frame, so a rest needs a JavaScript timer |
| L2 | The settings sheet does not stop the flame behind it. It is an RN `Modal`, so the screen keeps its focus | Open, not changed | Goes together with L1 |
| L3 | The flame may twitch when its loop is stopped near the end of a breath (at about 0.9) | Open, not changed | Goes together with L1. Found by reading the code, not seen |
| L4 | The Reanimated flag `ANDROID_SYNCHRONOUSLY_UPDATE_UI_PROPS` could make every animation cheaper | Not used, 25 Dec 2026 | Its docs warn that a button inside a moving view can lose its press, and we have those: `perf/TESTING.md`, R9 |
| L5 | Ten old reveal files are not reachable: `RevealScene`, `Backdrop`, `RevealCard`, `RevealWords`, `RollingNumber`, `Sparkles`, `Stage`, `StreakBeat`, `WeekRow`, `useRevealAnimation` | Deleted | They are not in the repo any more. Today has its own `WeekRow` |

## Look picks and change requests

The owner's picks after watching both looks live on the emulator, 24 Dec 2026.

| Screen | Pick | Changes asked for | Status |
|---|---|---|---|
| Swipe | A | Show the real next card behind the top card, not a plain coloured card | Built 24 Dec 2026, seen on the emulator. Reduced motion not looked at again after a late tint fix; frame rate not measured |
| Reveal | A | A stronger card reveal. Idea: a different reveal for each rarity | To design, then build |
| Binder | B (two columns, giant word filters, round search button) | Fix what the walkthrough showed: typed text jumps against the placeholder, the cursor is too tall, the search button covers card names | To build |
| Card | B | | To build |
| Settings | Two rows: Reminder and Sign out; Reminder opens a scroll-wheel time picker | Review fixes of 24 Dec | Built and reviewed, 24 Dec 2026 |
| Rarity colours | Owner's own choice | Common: light cream or white. Rare: orange. Holo: the existing yellow gold, as it looks now. All three set in one file | To build |

## Review findings: final looks

From the independent reviews of 24 Dec 2026, one per category, after the looks were picked. B = Binder and Card, R = Settings and reminder. M = must fix, S = should fix.

| Id | What it is | Status | Why later, if later |
|---|---|---|---|
| B-M1 | A card the user does not own shows a blank frame when its photo fails | Fixed, 24 Dec 2026. Seen on the emulator unless the fix agent said otherwise | |
| B-M2 | Changing the filter shows an empty page, with touches going through, until the server answers | Fixed, 24 Dec 2026. Seen on the emulator unless the fix agent said otherwise | |
| B-M3 | Changing the sort or closing the search while scrolled does not go back to the top | Fixed, 24 Dec 2026. Seen on the emulator unless the fix agent said otherwise | |
| B-S4 | A hard fling runs into the end of the loaded cards: pages of 30 are too small for two columns | Fixed, 24 Dec 2026. Seen on the emulator unless the fix agent said otherwise | |
| B-S5 | The search shows the old count for a moment after typing | Fixed, 24 Dec 2026. Seen on the emulator unless the fix agent said otherwise | |
| B-S6 | The list sorts by price and grade, and search matches set names, but no screen shows them | Fixed, 24 Dec 2026. Seen on the emulator | The Card page shows them as three small facts under the name |
| B-S7 | A photo that failed offline stays failed when the internet returns | Fixed, 24 Dec 2026. Seen on the emulator unless the fix agent said otherwise | |
| B-S8 | "Remove animations" only takes effect after the app is restarted | Accepted, written in `DECISIONS.md` section 4 | The animation library reads the setting once at start |
| B-small | Cut names on tiles, weak contrast on the small filters and search hint, filters read as buttons, two repeated numbers, an untrue sentence about font scaling | Fixed, 24 Dec 2026. Seen on the emulator unless the fix agent said otherwise | |
| R-S1 | Closing the sheet while a wheel still moves loses the chosen time | Fixed, 24 Dec 2026. Seen on the emulator unless the fix agent said otherwise | |
| R-S2 | Tapping a row or using the screen reader makes the wheel jump before it slides | Fixed, 24 Dec 2026. Seen on the emulator unless the fix agent said otherwise | |
| R-S3 | A reminder set after 11 PM can arrive after midnight and still name the streak | Fixed, 24 Dec 2026. Seen on the emulator unless the fix agent said otherwise | |
| R-small | Notification channel after a phone restore, sheet left open after a notification tap, "Blocked" shown late, two repeated numbers, three sentences in the documents | Fixed, 24 Dec 2026. Seen on the emulator unless the fix agent said otherwise | |
| W-M1 | The Holo button and the screen reader's "Grade as Holo" grade at once, with no fly-out, so the card cannot be caught | Fixed, 24 Dec 2026. Seen on the emulator unless the fix agent said otherwise | |
| W-S2 | A quick second button press changes the grade of the card that is already flying | Fixed, 24 Dec 2026. Seen on the emulator unless the fix agent said otherwise | |
| W-S3 | With reduced motion, a touch just after the fade can grade the next card by accident | Fixed, 24 Dec 2026. Seen on the emulator unless the fix agent said otherwise | |
| W-S4 | A double tap on "Reveal my card" skips the whole reveal | Fixed, 24 Dec 2026. Seen on the emulator unless the fix agent said otherwise | |
| W-S5 | The offline message after card 8 does not fit on a small phone at the largest font | Fixed, 24 Dec 2026. Seen on the emulator unless the fix agent said otherwise | |
| W-S7 | The holo reveal had 9.7% janky frames in the debug build | Measured on the release build, 25 Dec 2026: 1.71% (1.69-2.86) in the holo preview, build `pullday-release-final4.apk` | Debug numbers are inflated |
| W-small | Hint hand after a button press, screen reader order and next card's name, iOS screen reader hiding, back button size, one colour and one number outside their one place | Fixed, 24 Dec 2026. Seen on the emulator unless the fix agent said otherwise | |

W = Swipe and Reveal.
