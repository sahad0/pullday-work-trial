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

- **Chosen:** the database key is user + day, so a second finish for a day cannot be saved. The finish and the reward card are saved in one step. Each finish also has a request ID, made on the phone.
- **Why:** the key covers a double tap and two phones. The request ID covers a lost answer: the app sends the same ID again and gets the first result back.

## 4. The day and the clock

- **Chosen:** the day is the user's local day at the moment of the 8th swipe. A challenge started at 11:55 pm and finished at 12:03 am counts for the new day.
- **Why:** this was confirmed for the trial.
- **Clock:** online, the server's clock decides the day, and the app corrects a wrong phone clock with it. A day in the future is rejected. Offline, the app has only the phone's clock, so there is a gap: see section 5.

## 5. Offline

- **Chosen:** a finished challenge can arrive up to 2 days late, and only for a day whose cards that user downloaded. Today's and tomorrow's cards are downloaded together, when the day saved on the phone is missing or old.
- **Why:** 2 days matches what can be downloaded ahead. The download check stops someone claiming a missed day they never opened.
- **Reward while offline:** there is none yet. Today says "All 8 sorted." The server picks the card when the finish arrives.
- **Known gap, accepted:** someone who downloaded a day's cards and missed that day can go offline, set the phone's clock back, finish it, and send it up to 2 days late. The server cannot see the difference from a day really played offline. This is the cost of offline play. A check with the phone's own clock can be fooled the same way, and could give an honest user the wrong day.

## 6. Timezone

- **The problem:** the same moment is a different day in different places. When a user travels, or changes the phone's timezone, their "today" can jump back or forward. Jumping back could let them play a day twice. Jumping forward can skip a calendar day they never had.
- **Rule 1: the day never goes backwards.** The server remembers the latest day it has seen for the user. No day can be played twice and there is never more than one card per day.
- **Rule 2: back-to-back days in either place keep the streak.** Each finished day is saved with the timezone the server has when it arrives. The app sends finished days before a new timezone, so that is normally the place where the day was finished. If the calendar skipped one day, the streak still continues when the new finish falls on the next day in the timezone of the previous finish. Los Angeles Monday night, then Tokyo Wednesday morning, is Tuesday in Los Angeles, so the streak is kept.
- **What is prevented:** a changed phone clock is corrected with the next answer that has the server's time, and the server never accepts a day that has not started (offline: section 5). A day that has ended cannot become today again, because the server stores today in the old timezone before it changes the timezone. The traveller rule cannot bring back a missed day, because a day missed at home is missed in both timezones.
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

- The card count, the rarities, the swipe directions and the day rules are settings on the server. The first three are sent to the app with the challenge. The day rules are not.
- If the card count changes: one setting on the server, and the challenge follows by itself. But "8" is still written in four texts of the app: `WaitingDay`, `FinishDay`, `TodayLoading` and `WelcomeScreen`.

## 11. App foundation

- **One place for each design value.** Colours, fonts, spacing and radius live in `src/theme`. Screens use names such as `primary` and `textPrimary`, never hex values. A dark mode would be a second palette, picked in `useTheme`.
- **One text component.** Every text goes through `AppText`, so the font can be changed in one file.
- **Scaling.** React Native sizes already follow the pixel density. `scale()` only adjusts for screen width, by half the difference and within 0.85 to 1.25.
- **Large system fonts.** Normal text follows the font size of the phone up to a limit for each text style, set in `typography.ts`: hero 1.15, title 1.25, heading 1.6, body 2, inputs and buttons 1.5, labels 1.5. Big headings grow little, as Android 14 and iOS do with their own large text. Reading text can reach 200%. The trade-off: labels, inputs and buttons stop at 150%, below the 200% that WCAG and Apple recommend. The name and the rarity on a binder card follow it up to 140%: `tile.ts` works out their size, because every tile needs the same height. Text that does not follow it: the giant words and names, the search field and the rolling streak number, which are already very large and must fit the width; the three small filters above the grid, which must fit beside two buttons; and text that is part of a drawn card.
- **Reduced motion is read once, when the app starts.** After switching "Remove animations" on or off, the app must be restarted to follow it.
- **Portrait and light only.** The starter allowed rotation and followed the system dark mode. Neither is designed yet, so both are fixed for now. `expo-system-ui` makes the light setting work on Android too.
- **Server data:** TanStack Query with one Axios client. The login token is in SecureStore; other saved data is in MMKV.
- **Development build, not Expo Go.** MMKV and the keyboard package have native code. This stays inside the managed workflow: `android/` is generated and not committed.
- **Clearly a test app.** The name is "Pullday (test)", the launcher icon has a TEST band, and the splash screen has a TEST label. All drawings are our own, made from `assets/source/icon.svg`. The screens have no test badge, and the developer menu is hidden, so the app itself looks like the product.
- **The developer menu is hidden.** It is a tool for testers, not part of the product, so no screen shows a hint of it. It opens with the link `pullday-test://dev-menu`, or by holding the logo on Today or the word "pullday" on the sign-in screen for 2 seconds. Not by shaking: that needs a sensor package and is awkward on an emulator. The link and the logo also work in a release build. The menu is open to everyone in this test build, also signed out, because the server URL must be changeable before signing in. It is no way past sign-in: closing it goes back to the screen the user is allowed to see. Before real users get the app, `DEBUG_TOOLS` must be off on the server and the menu must be removed from the build.
- **Moving the day** works like a real midnight: swipes, finishes and a card not revealed yet stay on the phone. A finish that waits is sent first. The two resets delete all of it.
- **Known limits of moving the day:** after a timezone change to the west, +1 can leave the day of the server the same, because its day never goes back (`day_high_water`). After −1, cards that were already used by a finish after midnight are refused (`deck_already_used`).
- **Another server needs `https://` in a release build.** Android blocks plain `http://` there, and we did not switch that protection off for a test tool. A development build accepts it.
- **The tab is called "Binder".** The starter called it "Collection". Its test IDs are unchanged.

## 12. Caching and offline

TanStack Query is the only cache for server data; requests say `no-store`, because Android would also keep answers. Nothing polls. The times are in one file, `src/api/cacheTimes.ts`. A query retries twice, but not after a 4xx answer; an action does not retry by itself. What is saved for a user is removed when they choose to sign out, except the reminder choice.

| Data | How long it is fresh | Saved on the phone | Asked again when | Why, and the cost |
|---|---|---|---|---|
| `GET /me` | 60 seconds | Yes | When older than 60 seconds: the app is opened again, internet comes back, a screen that uses it opens. Always: a new day, pull to refresh on Today, a refused finish, a finish sent on a later day | Today opens at once and offline. The streak can be up to a minute old. |
| `GET /daily` | Until the day changes | Yes, with tomorrow's cards | A new day, pull to refresh, Retry, signing in, a changed timezone, a refused finish, after the finish of a day that the phone made itself from tomorrow's cards, when `/me` says another phone finished the day | The cards of a day never change. A day finished on another phone shows after the next `/me`. |
| `GET /cards` (binder) | 30 minutes | No | After a finished day (also one finished on another phone), pull to refresh, and when older than 30 minutes: internet comes back or the list is opened again | Cards never change. Offline, only lists that are still in memory show. Pull to refresh and a finished day load only the first page again; the others come back on scroll. A list older than 30 minutes loads all its open pages again, up to 20 requests. |
| Binder searches | 30 minutes, dropped 5 minutes after last use | No | The same | Each typed search is its own list, so they would pile up. |
| `GET /cards/:id` | 24 hours | No | Never in normal use | A card never changes. |
| `GET /collection` | Until a day is finished | Yes: card ids and the day each was won | After a finished day (also one finished on another phone), pull to refresh, signing in | Only this route has the day each card was won. The week row and "In your binder since" need it, also offline. |

- **The day.** The app uses the phone's timezone with the server's clock: every `/me` and `/daily` answer has the server's time, and the app saves the difference. So a wrong phone clock still gives the right day. Changed while offline: section 5.
- **Finishing a day.** After the 8th swipe the finished day is saved in a list on the phone, and then sent. It leaves the list when the server accepts it, refuses it with one of the known codes, or the user signs out. Otherwise it stays, and is sent again with the same request ID: when the app starts, is opened, gets internet back, or on Retry. It is a list, because two days can be finished offline.
- **Clock ahead while offline:** if the server still says the day has not started, the app sends it again for the day of the cards. That day came from the server.
- **Changed timezone:** finished days are sent first, then the new timezone. Why: the server judges a day with the timezone it has, so a day finished before a flight needs the old one. If the server says a day has not started, the app sends the new timezone and then the same day again: after flying east that day has only started in the new place. If the timezone cannot be sent, the day waits. If the server does not know the timezone, the day is not held back. Known gap: signing in sends the timezone too, so after an expired login and a flight, an old day is judged with the new one.
- **Expired login:** finished days, half-done swipes and a card not revealed yet stay on the phone, and are there after signing in again. Why: the user did not choose to leave. Another user does not see them. Choosing to sign out removes them, also a finish that was not sent.
- **Finished on another phone:** `/me` says today is done while the saved day is not. Then the app asks for the day, the won cards and the binder again. Why: `/me` is asked often anyway, so nothing polls.
- **Introduction:** it is shown when the server says the user has not seen it (`onboarded` in `/me`). Finishing or skipping it is saved on the phone at once, and then sent, so it works offline and is not shown again on a second phone or after a reinstall. Known gap, accepted: signing out before it was sent shows it again.
- **Signing in and the introduction are one route** (`/login`). The picture must change without a break, and a second route would replace it. The cost: one screen has two jobs, so the form, the picture and the movement are in separate files.
- **After signing in, the picture flies straight to Today** for someone who already saw the introduction. The flight never waits for the network: `/daily` and `/collection` are asked at the same moment, and Today shows placeholders for what is still missing. The cost: the end of the flight must look the same as the loading state of Today, so both use one component.
- **While a finish waits:** Today says "All 8 sorted." and has a "Try again" button. The challenge of that day cannot be opened again.
- **Refused finish:** Today says "That day could not be counted" for the rest of that day, or until the next finish is sent.
- **Late reveal:** when the server accepts a finish, the won card is saved on the phone until the user has seen it. So it also comes a day later, or after the app was killed. The cost: only the last card is kept. When two days are sent together, the first goes straight to the binder.

## 13. Platform capability: daily reminder

- **Chosen:** one notification a day at a time the user picks on three scroll wheels, in steps of 5 minutes (8:00 PM at first), only on days that are not finished yet. Tapping it opens Today.
- **Why this one:** the app is a daily habit, and a missed day ends the streak. A notification is the one thing that reaches the user while the app is closed. No screen can do that.
- **Why on the phone, and not a push server:** the phone already knows if today is finished and what time it is. So it works offline, and the backend stays small.
- **Not chosen:** a home-screen widget (native code for each platform, and the user has to add it first) and haptics alone (nice, and used, but they do not bring anyone back).
- **The rule:** all planned reminders are removed and planned again when the app starts or is opened, a day is finished, the day changes, the choice changes, or someone signs in or out. The next three are planned: from today when today is not finished and the time is still to come, and otherwise from tomorrow. Three, so someone who does not open the app is still reminded, and is then left alone.
- **Finished means finished on this phone too,** also when the server does not have it yet.
- **The streak is only in the text of the first day that can still be played.** After a missed day it would be a lie.
- **Permission:** never asked at the first start. The app asks once, after the first card is revealed, with its own question first. Only a yes shows the question of the system. After a no the reminder is only in Settings. When the phone blocks our notifications, or only this channel, Settings says so and opens the settings of the phone.
- **While the app is open** nothing is shown, and opening the app removes a reminder that is still in the notification list.
- **The choice stays after signing out,** per user. Only the planned reminders are removed.
- **No exact alarms on Android 12 and later.** They need an extra permission on Android, which the user must turn on by hand. The cost: the reminder usually comes within an hour after the chosen time, and later when the phone is saving battery (battery saver, Doze).
- **What the package brings along:** `expo-notifications` adds the permissions to show notifications and to start after a reboot, with a receiver that plans the reminders again. Its dependencies also add Firebase parts and permissions for launcher badges. We do not use those: there is no push server.
- **Timezone:** the time is worked out with the timezone the phone reports now. The date functions of Hermes keep the old timezone when the phone travels while the app is running.
- **iOS:** the same code. There is no channel, the planned time is counted as seconds from now, and the system asks for permission only once. The build has no push entitlement. Not tested: there is no iOS build.
- **Known limits:** a day finished on another phone is not known here until the app is opened. "Force stop" in the system settings removes the planned reminders on every Android phone, until the app is opened again. Some phone makers do the same when the app is swiped away. Someone who owns every card still reads "Your pull is waiting", but can only win the streak. After a flight, the old timezone counts until the app is opened. After a flight west, a day that is already finished can start again on the calendar of the phone. Then one reminder can come for it. A time from 11 PM on can arrive after midnight, so its text does not name the streak. Opening the app after the chosen time without playing plans from tomorrow, so a late reminder for today does not come any more. On the one night a year the clocks change, a reminder in the night can move by up to an hour.

## Contract changes

- `GET /daily`: also returns tomorrow's challenge, the settings, and the reward when the day is finished.
- `GET /me`: adds `today`, `todayCompleted`, `bestStreak`, `onboarded` and `debugOffsetDays`.
- `Card`: adds `thumbUrl`, `largeUrl`, `placeholder` and `imageOk`.
- `POST /auth/login`: accepts the device timezone.
- `POST /daily/complete`: `reward` is `null` when the user already owns every card.
- `GET /cards`: adds `order` (`asc` or `desc`), `filter` (`all`, `owned`, `missing`), three more sorts, and `view=tile` for the binder: light rows with `owned`, plus counts.
- `GET /collection`: adds the day each card was acquired.
- New: `POST /auth/logout`, `POST /me/onboarded`, `GET /catalogue`, `GET /health`, and the three `/debug` routes.

## Still open

- The daily ping that stops the free project being paused is not set up yet.
- A search that looks like a database attack is blocked by Supabase's firewall before it reaches our code, and the reply is a web page, not our error format. The app must handle that.
- The traveller rule uses the time and the timezone the server has when the finish arrives. A traveller who finishes offline and sends it late may not get it.
- Login has no limit on wrong passwords. The brief asks for plain email and password login; a real launch would add one.
