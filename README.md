# Pullday (test app)

Pullday is a card collecting app built around a daily habit: sort 8 cards by rarity with a swipe, get one new card for your collection, keep your streak going.

This is the app as the previous developer left it. It runs, but it is not ready to launch. See `KNOWN_ISSUES.md` for what early testers reported.

## Requirements

- Node 22.13+ (22.x), 24.3+ (24.x) or 26+, as required by React Native 0.88
- An Android phone (or emulator) with USB debugging on
- Android Studio's SDK and a JDK 17 if you build locally

## Run it

```bash
npm install
npx expo start
```

Open it in Expo Go, or build a development build:

```bash
npx expo run:android
```

## Build an APK

Locally (needs the Android SDK and JDK 17):

```bash
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
# APK: android/app/build/outputs/apk/release/app-release.apk
```

Or with EAS: `npx eas-cli build --profile preview --platform android`.

## What is where

| Path | What |
| --- | --- |
| `app/` | Screens (expo-router) |
| `components/` | Card tile and swipe card |
| `api/contract.ts` | The API the app will talk to. There is no server yet. |
| `api/client.ts` | Fetch wrapper. Reads the server URL from `EXPO_PUBLIC_API_URL`. |
| `data/cards.json` | The card catalogue the app currently reads, generated from `data/data.sql` by `scripts/build-cards-json.mjs` |
| `data/schema.sql`, `data/data.sql` | Postgres schema and data for the same catalogue |
