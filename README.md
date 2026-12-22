# Pullday (test app)

Pullday is a card collecting app built around a daily habit: sort 8 cards by rarity with a swipe, get one new card for your collection, keep your streak going.

This is a work-trial project, not a real product. The repo starts from the starter app as received (the first commit) and builds on it.

## Status

| Part | State |
| --- | --- |
| Backend | Built, deployed and tested |
| Card images | Small versions made and stored |
| App | Still the starter. Work starts next: measure it, then rebuild it on the backend |

## What is where

| Path | What |
| --- | --- |
| `app/`, `components/`, `lib/` | The app (Expo, expo-router). Still the starter code |
| `api/contract.ts` | The typed API the app talks to |
| `api/client.ts` | Fetch wrapper. Reads the server URL from `EXPO_PUBLIC_API_URL` |
| `backend/` | The server behind the contract |
| `data/` | The card catalogue as given (`schema.sql`, `data.sql`, `cards.json`). Not changed |
| `DECISIONS.md` | What was decided, and why |
| `PLAN.md` | The plan, the checklist and the test list |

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
| User | `GET /me`, `PUT /me/timezone` |
| Cards | `GET /cards`, `GET /cards/:id`, `GET /catalogue` |
| Collection | `GET /collection` |
| Daily | `GET /daily`, `POST /daily/complete` |
| Developer | `POST /debug/time`, `POST /debug/reset-today`, `POST /debug/reset-account` |
| Health | `GET /health` |

### Test accounts

The password for all of them is `pullday123`. Each one goes back to its starting state every time it signs in.

| Email | State |
| --- | --- |
| `new@pullday.test` | Brand new, nothing done |
| `today@pullday.test` | 12-day streak, today's challenge not done yet |
| `done@pullday.test` | 30-day streak, today already done |
| `missed@pullday.test` | Had a 40-day streak, missed yesterday |
| `collector@pullday.test` | Owns 300 cards |

### Run the backend

```bash
cd backend
cp .env.example .env.local   # then fill in the values, see backend/README.md
npm install
npm run setup                # tables, cards and test accounts
npm run dev                  # http://localhost:8787
npm test                     # runs the tests against the hosted server
```

## App

### Requirements

- Node 22.13+ (22.x), 24.3+ (24.x) or 26+, as required by React Native 0.88
- An Android phone (or emulator) with USB debugging on
- Android Studio's SDK and a JDK 17 if you build locally

### Run it

The app uses yarn. The backend uses npm.

```bash
yarn install
yarn start
```

Open it in Expo Go, or build a development build:

```bash
npx expo run:android
```

### Build an APK

Locally (needs the Android SDK and JDK 17):

```bash
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
# APK: android/app/build/outputs/apk/release/app-release.apk
```

Or with EAS: `npx eas-cli build --profile preview --platform android`.
