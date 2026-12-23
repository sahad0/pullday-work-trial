# Decisions

Status: the backend is built, deployed and covered by automatic tests that run against the hosted server. The app sections are added as the app is built.

## 1. Backend: Supabase

- **Chosen:** Supabase free plan for the database, the API (one Edge Function) and image storage.
- **Why:** the starter's data is already Postgres. One service covers all three needs, costs nothing, and does not sleep between requests. Postgres knows every timezone, so the user's local day is worked out in the database.
- **Not chosen:** Render's free plan sleeps and takes up to a minute to wake. Cloudflare's free plan allows too little processing time per request for password checks.
- **Cost:** a free project is paused after 7 days without activity. A daily ping prevents it.

## 2. Swipes stay on the phone

- **Chosen:** right or wrong is decided on the phone. Each swipe is saved on the phone at once. The server gets one call after the 8th swipe, with all 8 answers.
- **Why:** the brief says "finishing all 8 counts; the score does not". The swipes are the daily ritual, so they do not need a server call each. The contract works the same way: one `complete` call.
- **Known gap:** if the app's storage is cleared in the middle of a challenge, the user gets the same 8 cards and can swipe them again. They gain nothing: the reward, the streak and the collection are decided by the server once per day, and every card's rarity is visible in the catalogue.
- **Platforms:** no phone storage reliably survives a wipe. On Android, "Clear storage" and uninstall delete everything. On iOS the Keychain usually survives an uninstall, but Apple does not promise it.
- **If the score matters later:** send each swipe to the server in the background and let the server keep the first answer per card. That is one table and one route added.

## 3. One finish per day

- **Chosen:** the database allows one finished day per user per day. The finish, the streak step and the reward card are saved in one step.
- **Why:** it covers a double tap, two phones, and the case where the server saved but the response was lost. The app retries with the same request ID and gets the first result back.

## 4. The day and the clock

- **Chosen:** the day is the user's local day at the moment of the 8th swipe. A challenge started at 11:55 pm and finished at 12:03 am counts for the new day.
- **Why:** this was confirmed for the trial.
- **Clock:** the server's clock decides the day. Changing the phone's clock changes nothing. A day in the future is rejected.

## 5. Offline

- **Chosen:** a finished challenge can arrive up to 2 days late, and only for a day whose cards that user downloaded. Today's and tomorrow's cards are downloaded whenever the app is open with internet.
- **Why:** 2 days matches what can be downloaded ahead. The download check stops someone claiming a missed day they never opened.
- **Reward while offline:** the app shows a sealed "your card is waiting" state. The server picks the card when the finish arrives.
- **Known gap:** a modified app that downloaded yesterday's cards could claim it played yesterday offline. Closing this needs device verification from Google and Apple.

## 6. Timezone

- **The problem:** the same moment is a different day in different places. When a user travels, or changes the phone's timezone, their "today" can jump back or forward. Jumping back could let them play a day twice. Jumping forward can skip a calendar day they never had.
- **Rule 1: the day never goes backwards.** The server remembers the latest day it has seen for the user. No day can be played twice and there is never more than one card per day.
- **Rule 2: back-to-back days in either place keep the streak.** Each finished day is saved with the timezone it was finished in. If the calendar skipped one day, the streak still continues when the new finish falls on the next day in the timezone of the previous finish. Los Angeles Monday night, then Tokyo Wednesday morning, is Tuesday in Los Angeles, so the streak is kept.
- **What is prevented:** changing the phone's clock does nothing. A day that has ended cannot become today again, because the server stores today in the old timezone before it changes the timezone. The traveller rule cannot bring back a missed day, because a day missed at home is missed in both timezones.
- **What cannot be fully prevented:** a user who changes the phone's timezone before their day ends looks the same as a real traveller, so they can stretch that day by some hours. Stopping that would need location checks, which is too much for a daily streak.
- **Tried and removed:** keeping the streak for any timezone change inside 48 hours. That also brought back a streak after a really missed day.
- **Cost:** a timezone change can make one day a few hours longer or shorter, the same as for a real traveller.

## 7. The daily cards

- **Chosen:** 8 cards per user per day, picked by a fixed rule from the user and the date. The same user always gets the same 8 for that day.
- **Why:** nothing has to be stored or prepared, and tomorrow's cards can be downloaded early.

## 8. Images

- **Found:** the originals are 1 to 4 MB each and up to 2,600 px wide. 27 return "not found". 130 sit on a host that takes about 4 seconds. 44 more load fine but are random stock photos, not cards.
- **Chosen:** a script makes two small versions of every image once: a grid size (about 37 KB) and a detail size (about 380 KB), plus a tiny blur placeholder. The given `cards` table and its data are not changed: our image fields live in our own `card_images` table and the server joins them in. The app still handles any image failing.
- **Why:** real products serve sized images, and real images still fail. Downloading 3 MB per grid tile is the main cause of the starter's lag.
- **Reward:** the server does not pick a card with a known missing image as a reward. Those cards stay in the catalogue and in challenges.
- **The 44 stock photos are left as they are.** They are valid images in the data we were given, and the server does not judge what a picture shows.
- **Cost:** the small versions use 830 MB of the 1 GB of free storage.

## 9. Test accounts

- **Chosen:** the five accounts are stored as real history relative to today, and are put back to their starting state each time someone signs in with them.
- **Why:** "today already done" and "missed yesterday" go out of date every day, and change when someone uses the account.

## 10. Built to change

- The card count, the rarities and the day rules are settings on the server, sent to the app with the challenge.
- If the card count changes, one setting changes. The app reads the count from the challenge.

## 11. App foundation

- **One place for each design value.** Colours, fonts, spacing and radius live in `src/theme`. Screens use names such as `primary` and `textPrimary`, never hex values. A dark mode would be a second palette, picked in `useTheme`.
- **One text component.** Every text goes through `AppText`, so the font can be changed in one file.
- **Scaling.** React Native sizes already follow the pixel density. `scale()` only adjusts for screen width, by half the difference and within 0.85 to 1.25.
- **Large system fonts.** Font scaling is never turned off, but each text style has a limit, set in `typography.ts`: display 1.15, title 1.25, heading 1.6, body 2, inputs and buttons 1.5, label and caption 1.5. Big headings grow little, as Android 14 and iOS do with their own large text. Reading text can reach 200%. The trade-off: labels, inputs and buttons stop at 150%, below the 200% that WCAG and Apple recommend.
- **Portrait and light only.** The starter allowed rotation and followed the system dark mode. Neither is designed yet, so both are fixed for now. `expo-system-ui` makes the light setting work on Android too.
- **Server data:** TanStack Query with one Axios client. The login token is in SecureStore; other saved data is in MMKV.
- **Development build, not Expo Go.** MMKV and the keyboard package have native code. This stays inside the managed workflow: `android/` is generated and not committed.
- **The tab is called "Binder".** The starter called it "Collection". Its test IDs are unchanged.

## Contract changes

- `GET /daily`: also returns tomorrow's challenge, the settings, and the reward when the day is finished.
- `GET /me`: adds today's date, best streak and `onboarded`.
- `Card`: adds `thumbUrl`, `largeUrl`, `placeholder` and `imageOk`.
- `POST /auth/login`: accepts the device timezone.
- `POST /daily/complete`: `reward` is `null` when the user already owns every card.
- `GET /cards`: adds `order` (`asc` or `desc`), `filter` (`all`, `owned`, `missing`), three more sorts, and `view=tile` for the binder: light rows with `owned`, plus counts.
- `GET /collection`: adds the day each card was acquired.
- New: `POST /auth/logout`, `POST /me/onboarded`, `GET /catalogue`, `GET /health`, and the three `/debug` routes.

## Still open

- The daily ping that stops the free project being paused is not set up yet.
- A search that looks like a database attack is blocked by Supabase's firewall before it reaches our code, and the reply is a web page, not our error format. The app must handle that.
- The traveller rule uses the time the server received the finish. A traveller who finishes offline and sends it late may not get it.
- Login has no limit on wrong passwords. The brief asks for plain email and password login; a real launch would add one.
