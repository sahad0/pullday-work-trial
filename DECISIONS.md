# Decisions

Status: backend decisions, written before the build. This file is updated in the same commit as the code it describes.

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
- **Others do the same:** Duolingo and Kahoot keep offline progress on the phone and sync later.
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

- **Chosen:** the day never goes backwards for a user. A streak survives a timezone change if under 48 real hours passed between two finished days. There is never more than one card per day.
- **Why:** a traveller should not lose a streak over a calendar day they never had, and changing timezone should never earn anything.
- **Cost:** a timezone change can make one day a few hours longer, the same as for a real traveller.

## 7. The daily cards

- **Chosen:** 8 cards per user per day, picked by a fixed rule from the user and the date. The same user always gets the same 8 for that day.
- **Why:** nothing has to be stored or prepared, and tomorrow's cards can be downloaded early.

## 8. Images

- **Chosen:** a script makes two small versions of every image once. The original URL is kept untouched and a small-image field is added. The app still handles any image failing.
- **Why:** the originals are 1 to 4 MB each, 71 are broken and 130 are on a slow host. Real products serve sized images, and real images still fail.
- **Reward:** the server does not pick a card with a known missing image as a reward.

## 9. Test accounts

- **Chosen:** the five accounts are stored as real history relative to today, and are put back to their starting state each time someone signs in with them.
- **Why:** "today already done" and "missed yesterday" go out of date every day, and change when someone uses the account.

## 10. Built to change

- The card count, the rarities and the day rules are settings on the server, sent to the app with the challenge.
- If the card count changes, one setting changes. The app reads the count from the challenge.

## Contract changes

- `GET /daily`: also returns tomorrow's challenge, the settings, and the reward when the day is finished.
- `GET /me`: adds today's date and best streak.
- `Card`: adds a small-image URL and a blur placeholder.
- `POST /auth/login`: accepts the device timezone.
- New: `POST /auth/logout`, `GET /catalogue`, `GET /health`, and the three `/debug` routes.
