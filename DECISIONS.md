# Decisions

## What the brief asks, and where it is answered

| The brief asks | Our answer | State |
|---|---|---|
| Take over the starter and fix it | Section 1 | Done |
| A real hosted backend, no mock or fake | Section 8 | Done |
| 8 cards a day; swipe left, right or up; every swipe is final and shows right or wrong | Section 8 | Done |
| The swipe follows the finger, respects a fast flick, can be caught mid-flight, shows its direction before release | UI-thread gesture (section 1) | Done |
| A first-time user knows what to do | A hand hint on the first card, or a text with reduced motion | Done |
| A swipe is never graded twice | Section 1 | Done |
| An accessible way to grade | Three buttons under the card | Done |
| One new server-chosen card as reward, with a reveal that responds to touch | Section 8 | Done |
| The reward is saved exactly once, even if the app is killed during the reveal | Section 8 | Done |
| Reduced motion is respected | Read at app start (section 15) | Done |
| The whole catalogue, cards not owned greyed out, search and sort, a tap opens details | Binder and Card page | Done |
| About 2,000 cards, smooth on a cheap Android, also flung hard and stopped | Section 1 | Built; not measured yet |
| A failed photo shows a placeholder | Section 1 | Done |
| The day is the user's local day | Section 3 | Done |
| Changing the phone's clock does not change the streak | Section 4 | Done online; offline gaps in section 7 |
| The whole challenge works offline and counts once, for the day it was done | Section 6 | Done |
| Whether the reward shows offline is our call | Section 6: only after the server answers | Done |
| Kill, background and phone call resume | Section 6 | Done, except a half-done challenge after midnight (section 15) |
| A lost network answer still gives exactly one finish | Section 8 | Done |
| Five test accounts | Rebuilt at the first sign-in of a day, unless a challenge was finished that day | Done |
| One platform capability, with a reason | Section 9 | Done |
| Loading, empty, error and offline states on every data screen | All that apply, on Today, Challenge, Binder and Card | Done |
| Touch targets, contrast, screen reader labels; nothing clips at the largest font | Section 10 | Checked on an emulator |
| Expo managed workflow with development builds | `android/` is generated, not committed | Done |
| Android required, iOS in principle | Section 13 | Emulator only; real phone not done yet |
| Clearly a test app | Named "Pullday (test)", TEST band on icon and splash | Done |
| Developer menu: time ±1 day, server URL, reset today, block JS 2 s | Hidden; open with `pullday-test://dev-menu` or hold the logo 2 s | Done |
| Contract changes are listed | Section 14 | Done |
| README: a fresh clone runs in under 10 minutes | | Not tried from a fresh clone yet |
| Performance script; before and after numbers; 5-minute memory run; cold start | | Not done yet |
| Release APK, and a recording on a real phone | | Not done yet |
| One requirement change during the trial | | Not received yet |

## 1. Problems found in the starter

How they were found: we started from the testers' complaints in `KNOWN_ISSUES.md`, read the code for each cause, and used the app on an emulator. Numbers will be added after measuring.

| Complaint or finding | Cause in the code | Fix |
|---|---|---|
| "collection screen lags" | Every tile downloaded the full photo, 1 to 4 MB. All 1,993 cards were held in memory in an untuned list. Tiles drew again on every change, and each tile searched the list of owned cards. | Two small sizes of each photo, made once. Pages of 100 from the server in a recycling list. Memoised tiles; the server says which cards are owned. |
| "swiping feels sticky, half my swipes don't register" | The swipe ran on the JS thread and ignored how fast the finger moved. | Gesture and animation on the UI thread; a fast flick counts. |
| "swiped fast and it graded two cards at once" | A card could be swiped again while it was flying out. | A touch catches a flying card. It is graded only after it leaves the screen, and only once. |
| "some cards are just blank" | A failed photo left an empty tile. | A drawn card back in the grid, with the name below it. A blank card with the name on large cards. |
| "phone font set to large and the names overlap" | Fixed heights around text that grows. | Text follows the system size with a limit per style; tile heights are worked out from it. |
| "the app feels slower the longer I use it" | Listeners were never removed. | Removed when the screen closes. |
| No backend | The app read a JSON file inside the app. | A real hosted server. |
| A kill lost the challenge | Answers lived only in memory. | Each swipe is saved on the phone at once. |
| Wrong day | The day was the UTC day from the phone's clock. | The user's local day, decided by the server. |

## 2. Who decides what

**The server decides the day, the streak, the cards and the reward. The phone only shows them.** Every rule below follows from this.

## 3. What is "today"?

- The server takes its own clock and reads it in the user's time zone.
- The server remembers the latest day it gave the user. **Today never goes back.**
- The day of a finish is the local day of the 8th swipe (confirmed for the trial). Started at 11:55 pm, finished at 12:03 am: it counts for the new day.

## 4. What if the user changes the phone's clock?

- **Online: nothing happens.** The answers of `/me` and `/daily` carry the server's time, and the phone corrects itself with it.
- **Offline, clock forward:** the phone shows a new day with no cards, because cards only come from the server. A finish sent for a day that has not started is refused, and the phone sends it again for the day of the cards.
- **Offline, clock back:** a finish is never dated before the day of its cards.

## 5. What if the user changes time zone?

- **West (the date goes back):** the server's day does not go back. One long day, no second set of cards.
- **East (the date jumps ahead):** the new day starts early. A shorter day, like for any traveller.
- **East, and a whole date is skipped:** the skipped date gives no card and adds nothing to the streak. The streak continues only if the next finish arrives while it is still the next day in the place the user left. That proves no real day was left empty.
- **A faked time zone** goes through the same check, so it cannot bring back a day already missed.
- **Tried and removed:** forgiving any time zone change within 48 hours. It also brought back a really missed day.

## 6. How does offline work?

1. **The phone holds one day of cards.** Once loaded, the whole challenge works with no internet. The next day needs internet.
2. **Each swipe is saved on the phone at once.** A kill, a call or the background does not lose it.
3. **A finish made offline waits on the phone** and is sent by itself when the internet is back.
4. **It counts for its own day, however late it arrives.** The brief sets no time limit.
5. **The reward is shown only after the server answers.** Until then Today says "saved." Only the server may pick the card.
6. **The order is always:** send the finish, reveal its card, then the next pull. So there is never more than one card waiting.

**What the server checks on every finish:** the 8 cards were given to this user; they are that day's cards (or the day before's, for the midnight case); they have not been used; the day has started.

**Tried and removed:** downloading tomorrow's cards too. Two offline days meant one card arrived without a reveal, and it gave more room for clock tricks.

## 7. What can still be cheated

No server can know when something happened on a phone that was offline. Three gaps remain. Each looks exactly like an honest user.

- **Clock set back offline.** Someone opens the app on Monday, does not play, and later sets the clock back while offline, plays, and sends "Monday". This is the same as an honest user who played with no signal. With our app it repairs one day at most, and only until that phone fetches newer cards.
- **Clock forward offline.** A challenge finished offline with the clock one day ahead, and sent only on that next day, counts for the next day. The user gains nothing: the real day stays empty.
- **Time zone stretch.** A faked time zone looks like a real trip. It can bring tomorrow's card up to about a day early, once. Stopping it would need location checks.

**What nobody can get, even with a changed app:** a day that has not started in their time zone, a day whose cards were not given, two cards for one day, a chosen card, or anything on another account. (This test build has the debug routes on, which move a user's own day on purpose. They must be off for real users.)

## 8. Backend decisions

**Hosting: Supabase free plan** (Postgres, one Edge Function, photo storage).
- Why: the given data is already Postgres, one free service covers everything, and Postgres knows every time zone.
- Not chosen: Render (free plan sleeps), Cloudflare Workers (too little CPU time for password checks).
- The given `cards` table is unchanged. Everything else is in our own tables.

**Picking the 8 daily cards: a fixed shuffle.**
- The server orders all cards by a hash of user + date + a server secret + card id, and takes the first 8.
- Why: the cards are not stored, only that the day was given. The same user always gets the same 8 for a day, and nobody can guess the cards of another day or another user.
- At scale: save the day's 8 card ids on the first request, so 2,000 rows are not shuffled on every call.

**Picking the reward:** the same shuffle with a different seed, over cards the user does not own. A card with a known missing photo is never picked.

**The streak: counted, not stored.**
- Each finished day is one row. The server counts back from the newest row until a day is missing.
- Why: a stored counter goes wrong when an offline day arrives late or out of order. A count is always right.
- At scale: keep a counter in the user row as a cache, and rebuild it from the rows when a late day arrives.

**Exactly one finish and one card.**
- The database key is user + day, so a second finish for a day cannot be saved.
- The finish and the reward are saved in one step.
- Each finish has an id made on the phone at the first swipe. If the answer is lost, the phone sends the same id again and gets the same card.
- This covers a double tap, two phones, a kill during sending and a bad network, with no special case.
- The won card stays saved on the phone until the user has seen it, so a kill during the reveal does not lose it.

**Swipes are not sent one by one.** The brief says finishing counts and the score does not, so the server gets one call after the 8th swipe. If the score matters later: one table and one route.

**Photos.** Of the originals, 27 are missing and 130 sit on one slow host. The app shows a placeholder for any photo that fails.

## 9. Platform capability: a daily reminder

- **Chosen:** one local notification a day at a time the user picks, only on days not finished yet.
- **Why:** the app is a daily habit and a missed day ends the streak. A notification is the one thing that reaches the user while the app is closed.
- **Why local, not push:** the phone already knows if today is done. It works offline and needs no server.
- **Not chosen:** a home-screen widget (native code for each platform).
- **Permission:** asked once, after the first reveal. If refused, the reminder is offered only in Settings.
- **Edge cases:** the next 3 days are planned, and planned again whenever the app opens, so someone who stays away is reminded and then left alone. The time follows the phone's time zone when the app is next opened. The text names the streak only before 11 pm, because a later reminder can arrive after midnight.
- **At scale:** server push, so a day finished on another phone cancels the reminder.

## 10. Design choices

- **Look:** big, bold and playful, with one thing to do per screen and little chrome. Three rarity colours, chosen in one file.
- **Motion:** gestures and animations run on the UI thread. Each rarity has its own reveal. With reduced motion, movement is replaced by fades and text.
- **One place for each value:** colours, fonts and spacing live in `src/theme`. No screen has its own colour.
- **Large fonts:** text follows the system size up to a limit per style. Reading text reaches 200%; labels and buttons stop at 150%. The giant words and the streak number are sized to fit the width instead.
- **Light and portrait only.** The starter allowed dark mode and rotation, but neither was designed.

## 11. Build order

1. The backend, with tests against the hosted server.
2. App foundation: theme, API client, sign-in.
3. Today, Challenge, Reveal and Card screens.
4. Binder, paged from the server.
5. Offline sending, the reminder, the developer menu.
6. Final looks, review fixes, and the change to one day of cards.

One commit (`947e36f`) has 164 files. Moving the screens to the real server touched files that do not compile without each other.

## 12. What was cut

- A rich card page. It shows set, grade and price, as the brief allows.
- Tomorrow's cards and more than one offline day.
- A server call for each swipe.
- A push server, and a limit on wrong passwords.

## 13. Platform differences

| | Android | iOS |
|---|---|---|
| Tested | Emulator | Not built, not tested |
| Reminder | Needs a notification channel. Arrives within about an hour of the chosen time, later in battery saver. | No channel. The system asks for permission only once. |
| App storage | "Clear storage" and uninstall delete everything | The Keychain may survive an uninstall |
| Code | One `Platform.OS` case, in the welcome screen | |

## 14. Contract changes

The starter's `contract.ts` is unchanged. The additions are typed in `src/api/types.ts`.

- `GET /daily`: adds the server's time, the settings, and the reward when the day is finished.
- `GET /me`: adds `today`, `todayCompleted`, `bestStreak`, `onboarded` and `debugOffsetDays`.
- `Card`: adds `thumbUrl`, `largeUrl`, `placeholder`, `imageOk`.
- `POST /auth/login`: accepts the phone's time zone.
- `POST /daily/complete`: `reward` is `null` when the user owns every card.
- `GET /cards`: adds `order`, `filter`, three more sorts, and a light `view=tile` with counts.
- `GET /collection`: adds the day each card was won.
- New: `POST /auth/logout`, `POST /me/onboarded`, `GET /catalogue`, `GET /health`, and the `/debug` routes.

## 15. Still broken or not done

- Performance numbers on release builds are not measured yet.
- Not tested on a real phone, on iOS, or with a screen reader by ear.
- The free Supabase project pauses after 7 days without use. A daily ping is not set up.
- Clearing the app's storage loses an unsent offline day.
- A half-done challenge cannot be continued after midnight once it is closed, online or offline.
- Offline, the Binder has only the first page of each filter.
- Reduced motion is read when the app starts; after changing it, the app must be restarted.
- Labels and buttons stop growing at 150% font size.
