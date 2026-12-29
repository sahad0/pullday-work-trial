# Pullday (test app)

Pullday is a card collecting app built around a daily habit: sort 8 cards by rarity with a swipe, get one new card for your collection, keep your streak going.

![The main screens of the app](docs/screens.png)

The main screens. A tile marked "older build" is a screenshot from before the undo change.

This is a work-trial project, not a real product. The repo starts from the starter app as received (the first commit) and builds on it.

## Quick start

You need Node, JDK 17, the Android SDK and an emulator or phone: see [Requirements](#requirements). The app uses the hosted server, so the backend does not have to run.

```bash
yarn install
npx expo run:android
```

Sign in with `today@pullday.test` and the password `pullday123`.

## Status

| Part | State |
| --- | --- |
| Backend | Built, deployed and tested |
| Card images | Small versions made and stored |
| App | Built on the hosted server: login and introduction, Today, challenge, reveal, binder, card page and a developer menu for testers. Works offline |

## What is where

| Path | What |
| --- | --- |
| `src/app/` | Routes (expo-router). Thin files that point at a feature screen |
| `src/features/` | One folder per feature: `auth`, `onboarding`, `daily`, `reveal`, `collection`, `card`, `reminder`, `settings`, `dev-menu` |
| `src/components/` | Shared UI: `AppText`, `Button`, `TextField`, `Screen` and others |
| `src/theme/` | Colours, fonts, spacing and radius. The only place with colour and font values |
| `src/utils/` | Plain helpers: `scale`, `storage`, day and format |
| `src/api/` | The typed contract and the Axios client. The client uses the hosted server by default |
| `backend/` | The server behind the contract |
| `data/` | The card catalogue as given (`schema.sql`, `data.sql`, `cards.json`). Not changed |
| `DECISIONS.md` | What was decided, and why. Start here |
| `REQUIREMENTS.md` | Every requirement of the brief, its state and the proof |
| `perf/` | The performance script, its results and the tests by hand |

## Backend

A small TypeScript API on Supabase: Postgres, one Edge Function and image storage. The server decides the user's day, the 8 daily cards, the finished day, the reward card and the streak.

- Hosted at `https://hufoygzgcupmvtczgucs.supabase.co/functions/v1/api`
- [backend/README.md](backend/README.md): run it locally, deploy it, run the tests
- [backend/API.md](backend/API.md): every route, with fields, errors and examples
- [backend/SPEC.md](backend/SPEC.md): the exact rules the server follows

### Routes

| Area | Routes |
| --- | --- |
| Login | `POST /auth/signup`, `POST /auth/login`, `POST /auth/logout` |
| User | `GET /me`, `PUT /me/timezone`, `POST /me/onboarded` |
| Cards | `GET /cards`, `GET /cards/:id`, `GET /catalogue` |
| Collection | `GET /collection` |
| Daily | `GET /daily`, `POST /daily/complete` |
| Developer | `POST /debug/time`, `POST /debug/reset-today`, `POST /debug/reset-account` |
| Health | `GET /health` |

### Test accounts

The password for all of them is `pullday123`. Each one is rebuilt to its starting state at the first sign-in of each day, unless a challenge was finished on it that day. "Reset account" in the developer menu rebuilds it at any time.

| Email | State |
| --- | --- |
| `new@pullday.test` | Brand new, nothing done |
| `today@pullday.test` | 12-day streak, today's challenge not done yet |
| `done@pullday.test` | 30-day streak, today already done |
| `missed@pullday.test` | Had a 40-day streak, missed yesterday |
| `collector@pullday.test` | Owns 300 cards |

### Run the backend

Only needed to change the server. It needs your own Postgres database, for example a free Supabase project. The time for this was not measured.

```bash
cd backend
cp .env.example .env.local   # then fill in the values, see backend/README.md
npm install
npm run setup                # tables, cards and test accounts
npm run dev                  # http://localhost:8787
npm test                     # tests the hosted server, see below
```

`npm test` does not test the local server. It needs `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `DATABASE_URL_SESSION` and `DECK_SECRET` of the hosted project in `backend/.env.local`.

## App

### Requirements

- Node 22.13+ (22.x), 24.3+ (24.x) or 26+, as required by React Native 0.88
- An Android phone (or emulator) with USB debugging on
- Android Studio's SDK (`ANDROID_HOME` set) and JDK 17. `JAVA_HOME` must point to the JDK 17 folder. In PowerShell: `$env:JAVA_HOME = "C:\path\to\jdk-17"`

### Run it

The app uses yarn. The backend uses npm.

The app has native packages, so it needs a development build. It does not open in Expo Go.

```bash
yarn install
npx expo run:android     # builds and installs the development build, then starts Metro
```

The first build took about 4 minutes on our Windows PC with Gradle's downloads already there. The first build on a new computer takes longer. The app uses the hosted server, so no `.env` file is needed.

`yarn test` runs the app's unit tests with plain Node (22.18 or newer): the reminder, the day a finish counts for, the time until the next pull, sending a finished day again, the last 7 days of the streak, the sizes on Today's posters, the swipe, the result on the keys, and how names, counts and prices are written. `yarn lint` checks the app's code with ESLint, and `yarn typecheck` checks its types. `yarn format` formats the code with Prettier, and `yarn format:check` only checks it.

After the first build, `yarn start` is enough. Build again when a native package was added, such as `expo-notifications`: an older build stops at the start.

On Windows, a long folder path can break the native build (260-character limit). Easiest: clone into a short folder, such as `C:\pf`. Or build with this, in PowerShell:

```powershell
${env:ORG_GRADLE_PROJECT_expo.android.cmakeObjectPathMax} = '255'
npx expo run:android
```

Sign in with one of the test accounts above.

### Testing offline on an emulator

Keep the emulator's Wi-Fi on when you switch airplane mode on and off. With Wi-Fi off, the emulator's modem leaves a dead connection open after airplane mode, and every request then waits until the app is restarted. The starter app does the same. A real phone (Pixel 7a, Android 17) is back in seconds with mobile data only.

### Developer menu

For testers: move the day by one, reset today or the account, change the server, block the JS thread for 2 seconds. It also works in the release APK. Three ways to open it:

- **Signed in with a test account:** Settings, then "Developer menu". Other accounts do not see this row.
- **Signed out:** hold the big word "pullday" on the sign-in screen for 2 seconds.
- **With a computer:** `adb shell am start -a android.intent.action.VIEW -d "pullday-test://dev-menu" test.pullday.starter`, or `xcrun simctl openurl booted "pullday-test://dev-menu"` on an iOS simulator.

Good to know:

- **Preview reveal:** Common, Rare and Holo each play that reveal with a sample card. Nothing is won or saved.
- **Another server** must have an `https://` URL in the release APK. Only a development build accepts `http://`, such as a server on your own computer.

### Build an APK

Locally (needs the Android SDK and JDK 17):

```bash
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
# APK: android/app/build/outputs/apk/release/app-release.apk
```

On Windows PowerShell: `cd android; .\gradlew.bat assembleRelease`

Or with EAS: `npx eas-cli build --profile preview --platform android`.

## Performance

**APKs:** [the `card-details` release on GitHub](https://github.com/sahad0/pullday-work-trial/releases/tag/card-details) has our newest build: the card details page with price history, copies, story and set. [The `swipe-saved` release](https://github.com/sahad0/pullday-work-trial/releases/tag/swipe-saved) has the build before that: undo, and a swipe is saved also while JavaScript is blocked. [The `undo` release](https://github.com/sahad0/pullday-work-trial/releases/tag/undo) has the build before that, and the starter. The performance report was measured on the build before undo: [the `final14` release](https://github.com/sahad0/pullday-work-trial/releases/tag/final14). The swipe screen was measured again with undo: [requirement-change/performance/](requirement-change/performance/README.md). And once more before and after the fix for lost swipes: [perf/RESULTS.md](perf/RESULTS.md#a-swipe-is-saved-while-javascript-is-blocked).

- [perf/README.md](perf/README.md): what you need, and how to run the test. About 15 minutes for each build.
- [perf/RESULTS.md](perf/RESULTS.md): the starter against this app, with charts.
- [perf/TESTING.md](perf/TESTING.md): what was tested by hand, and the rare cases.

## What to hand in

| Item | Where |
| --- | --- |
| Repo with its full history | `https://github.com/sahad0/pullday-work-trial`, starter first (`8e0f1db`) |
| Our APK | `pullday-release-card-details.apk`, 96,386,947 bytes, built from commit `a1b7b77`, in [the `card-details` release](https://github.com/sahad0/pullday-work-trial/releases/tag/card-details). SHA-256: `9471c02ca9ba6081c7a2661c33f80961abeb91435c5fba19b5ceed2ba50d0bca`. It is about 30 MB larger than the build before, because of the canvas library of the price chart |
| Starter APK, the "before" of the script | `pullday-starter-release.apk`, 53,831,901 bytes, built from commit `8e0f1db` |
| Decisions | [DECISIONS.md](DECISIONS.md), with [REQUIREMENTS.md](REQUIREMENTS.md) as the checklist |
| Performance script, results and raw output | `perf/run.mjs`, `perf/RESULTS.md`, `perf/results/` |
| Screen recording, 3 to 5 minutes on a real phone, with a kill | Done on a Pixel 7a, by hand. Sent directly to the reviewers |
| The requirement change (undo) | [requirement-change/](requirement-change/README.md): what was asked, what was built, the checklist |

## The requirement change

During the trial one requirement changed: the user can undo the most recent swipe before the day is complete.

Everything about it is in one folder: **[requirement-change/](requirement-change/README.md)**. It has what was asked, what was built, the checklist, how it was checked and what was not tried.
