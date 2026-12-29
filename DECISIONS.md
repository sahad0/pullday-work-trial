# Decisions

Every requirement: [`REQUIREMENTS.md`](REQUIREMENTS.md). The test log: [`perf/TESTING.md`](perf/TESTING.md).

## 1. What was fixed and built

A real server decides the day, cards, streak and reward. The app shows it, works offline, and never counts a finish twice. **Order:** server, app, offline, reminder, developer menu, release tests, new Today and swipe.

**Fixed in the starter.** Numbers: release builds on an emulator.

| Complaint | Cause | Fix | Result |
|---|---|---|---|
| Collection lags | Each tile loaded the full photo, 1 to 4 MB | Small photos, pages of 100, recycled rows | Janky frames 10.0% → 3.0% |
| Swipes feel sticky | The swipe ran on the JS thread and ignored speed | It runs on the UI thread | Short flicks counted: 0 → 3 of 3 |
| Two cards graded at once | A flying card could be swiped again | A grade is final once | Same card twice: 4 → 0 of 6 tries |
| Blank cards | A slow or failed photo left a hole | Placeholder, small photos | Photos there after a stopped fling |
| Names overlap | Fixed heights | Text grows | – |
| Slower over time | Listeners stayed | Removed on close | No gain shown in 5 minutes |

**Measured** on the build of the report (`final14`). [All results](perf/RESULTS.md). Bold is worse.

| | Starter | Ours |
|---|---|---|
| Janky frames: collection/challenge | 10.0%/3.7% | 3.0%/**4.1%** |
| CPU time: collection/challenge | 6.4/1.6 s | 3.0/**2.4** s |
| Downloaded in 5 minutes | 1,698 MB | 1 MB |
| Memory after 5 minutes | 204 MB | **229 MB** |
| Cold start: first frame/first screen | 400/1,258 ms | **586/1,678** ms |

**Why worse:** the challenge draws more, on the UI thread: about 440 frames in the same 10 seconds against about 340, because the keys and the word show the result after every swipe. The starter loses or doubles swipes, which frame numbers hide. Our app is larger (66.6 against 53.8 MB; both files carry two processor types, and for one type the gap is about 7 MB), and Today waits 450 ms for the splash.

## 2. The decisions that matter

**Swipes and animations run on the UI thread, with Reanimated.** React Native's own way is simpler, but then busy JavaScript stops the card. With JavaScript blocked (developer menu), three swipes, the flame and the reveal's turn still move; buttons wait. *Cost:* harder code, more CPU and memory. A few janky frames are better than a stuck card.

**A swipe is saved on the UI thread too.** Before, the UI thread told JavaScript, and JavaScript wrote the answer. So a swipe made while JavaScript was blocked was lost when the app was killed. The hiring team found this. Now the UI thread writes the answer itself, before it tells JavaScript, and undo removes it the same way. The answers have their own file, because the storage library's hooks are not safe to use from two threads. *Cost:* storage work on the thread that draws ([measured](perf/RESULTS.md#a-swipe-is-saved-while-javascript-is-blocked)). A kill during the card's flight (up to 350 ms) still loses that swipe: it is saved when the flight ends.

**A swipe never waits, and the keys show the result.** The card is what you swipe. The word on top and the three keys tell at once if it was right. A finger on the flying card catches it; a finger elsewhere takes the next card. *Cost:* the brief asks for the result on the card, but the card has already left.

**The most recent swipe can be undone for 3 seconds (the requirement change).** An Undo key sits between the card and the three keys, under the thumb at the moment of the mistake. It comes with the first swipe and takes back only the most recent card, never the one before it. That card returns from the side it left. After an undo the key is off until the next swipe. The 8th swipe cannot be undone: it completes the day, and the key is gone. A line under the key runs out with the time, and the first time a badge counts 3, 2, 1. The time is short on purpose: an accidental swipe is noticed at once, and a guess that can be changed for long is no guess. Each swipe starts the time again. With a screen reader there is no limit. The server does not change: answers are sent only when the day is complete. *Cost:* the line draws for 3 seconds after each swipe, so CPU time in the swipe test rose from 2.4 to 3.3 s. Janky frames did not rise (1.1%). I accept that: the user sees how long undo is still possible. A mistake noticed later stays.

**The server counts the streak from the finished days. The phone only shows it.** A stored counter goes wrong when an offline day arrives late. *Cost:* the days are read each time.

**The day is the server's clock in the user's time zone.** A finish counts for the local day of the 8th swipe, so 11:58 pm counts for that day. *Cost:* offline, the server must trust the phone's day, within limits (section 6).

**Offline, the phone holds one day of cards.** The whole challenge works, is sent later by itself, and counts for its own day. The reward waits, because only the server picks it. *Cost:* no second day offline. I tried it, but a card could miss its reveal.

**A finish and its reward are saved once.** The server saves both in one step. A retry sends the same id and gets the same card. The phone saves every swipe when the card has left, and the 8th with its time and time zone. JavaScript puts the finished day in the list to send, at once or at the next start, and the list takes each day once. The won card is kept until its reveal was seen. So a kill on the same day loses no saved swipe. *Cost:* the next pull waits for the reveal.

**Signing out removes the user's files from the phone.** The next user starts clean. *Cost:* a half-done challenge starts again at card 1, an unsent day is lost (the app warns first), and an unseen reveal is skipped. The card is still won.

**An expired login only signs out.** The contract has no refresh token, so a 401 ends the session. Unsent work stays on the phone, and is sent when the same user signs in again. *Cost:* one more sign-in. With a refresh endpoint I would refresh once and repeat the request inside the interceptor.

**The platform capability is a daily reminder.** It brings people back when the app is closed. It is planned on the phone, without a push server, only for unfinished days. It asks once, after the first reveal. *Cost:* it knows only what this phone knows.

**No native module, only two small config plugins.** One lets Android remove its own splash, because the library's copy came back in 11 of 30 starts. The other turns off a memory checker that crashed about 1 in 80 to 100 starts. *Cost:* no widget, and no reports from that checker.

**I rewrote the screens and the data layer.** The starter decided everything on the phone and kept it in memory. I kept Expo's managed workflow, the contract and the card table.

**Supabase, free plan:** one service for database, API and photos. *Cost:* it pauses after 7 unused days.

**Design:** bold and playful, one task per screen, own colours and reveal per rarity. A missed day is never red. No dark mode or rotation.

**Cut:** a sign-up screen, a limit on wrong passwords.

**The card page tells what the data can prove, and no more.** Price of 13 weeks, copies at this grade, rarity among all cards, the story and its set. No sales, no other grades, no owners: we do not have them. What I chose:

- *The chart is one Skia canvas.* The finger, the pole and the gold card move on the UI thread, without a render of React. The giant price stays "right now", so the two never disagree. Prices are not red or green: this is a collection, not a stock. *Cost:* about 14 MB more in the APK for each processor type.
- *Sideways slides through the weeks, up and down scrolls the page.* The large card follows the same rule: it now tilts only when the finger starts sideways.
- *Views first, values later.* The first screen and the price poster are there from the first frame. A value that is not loaded yet is a small bar, and all values of one answer replace their bars together. Before, whole parts came in one after the other, and the opening felt restless. Copies, story and set are below the screen, so they are added in small steps after the card has landed: all at once they held up the screen for about 70 ms.
- *Back from further down* first scrolls to the top, and then the card flies home. From a link, or with reduced motion, the page fades where it is.
- *A card you do not have* shows the way to win it: "Start daily pull" or "Resume pull". When today's pull is done it says when the next one comes. When Today must finish something first, such as a reveal, it shows nothing.
- *Three facts need all cards*, so the server counts them (section 3). Without them the page leaves those lines out.

## 3. Changes to the contract

`contract.ts` is unchanged. Additions are in `src/api/types.ts`.

- `GET /daily`: server time, settings, and the reward when finished.
- `GET /me`: `today`, `todayCompleted`, `bestStreak`, `onboarded`, `debugOffsetDays`.
- `Card`: `thumbUrl`, `largeUrl`, `placeholder`, `imageOk`.
- `POST /auth/login`: optional time zone. `POST /daily/complete` returns `reward: null` when every card is owned.
- `GET /cards/:id`: `compared` and `setCards`, for the card page.
- `GET /cards`: `order`, `filter`, three more sorts, a light `view=tile`. `GET /collection`: the day each card was won.
- New: `POST /auth/logout`, `POST /me/onboarded`, `GET /catalogue` (not used by the app), `GET /health`, `/debug`.

## 4. iOS

Not built or tested: the brief judges on a real Android phone, and the time went there.

- **Should work, untested:** swipe, animations, photos, storage, reminder. Their libraries support iOS.
- **Build:** I would add signing and a build profile, and check the splash. Both plugins change only Android.
- **Reminder:** I would test the permission. iOS asks only once, and has no channels.
- **Sign-in:** I would test the form with the iOS keyboard. One fix uses an Android-only keyboard type.
- **Look:** I would check safe areas, iPad sizes and font names.
- **Speed:** I would measure with Xcode. The script needs `adb`, and one drawing setting is Android-only.

## 5. Not done, and next

- **Memory:** it rose from 210 to 271 MB in 30 minutes. In one longer test it peaked at 258 MB, then fell by itself. **No fix is shipped.**
  - The growth comes from the animated parts of the card page. A test build without Reanimated on that page grew 0.05 MB of native memory per opening, against 0.94 MB (first 20 of 40 openings, one run each, emulator, app in front). Over all 40 openings: 0.09 against 0.46 MB, and 0.24 and 0.26 MB for the two clean-ups below. Native memory fell after opening 20 in the three builds with Reanimated. That build also had no gesture detector and no card effects, so this does not prove that Reanimated alone is the cause.
  - I tried two clean-ups of the UI thread's JavaScript runtime: a forced garbage collection after each close, and telling it about the memory it holds outside. Each gave 0.78 MB per opening in one run (first 20), which can be noise. Total memory at the end was 207 and 221 MB, against 220 MB. The 13 MB can be noise: the unchanged build went 219, 204, 220 MB in the same run.
  - Read in the library's code, not measured: the UI runtime's copy of a view is kept alive by an object of React Native's runtime, so that runtime must clean up first. Open issues: [#11501](https://github.com/software-mansion/react-native-reanimated/issues/11501), [#11511](https://github.com/software-mansion/react-native-reanimated/issues/11511). I would take the library's fix, then measure again.
- No performance numbers from a real phone. A Pixel 7a was used for other checks.
- Not tested: a screen reader by ear, split screen, the script outside Windows.
- The debug routes are on for this test. A real release turns them off.

**Next:** measure on a cheap phone; lower the challenge's cost; build iOS; limit wrong passwords.

## 6. Known limits and rare cases

More on some: [`TESTING.md`](perf/TESTING.md#rare-cases-in-detail).

- **Half-done challenge:** lost when it is closed and next opened after midnight.
- **Clock set back, offline:** can repair one missed day, the last one downloaded. Direct API calls can finish more.
- **Clock set forward, offline:** works only in a challenge that is already open. Sent early, it counts for the cards' day.
- **Fake time zone:** can bring tomorrow's card early, once.
- **Flying east over a date:** the streak survives only if the next finish arrives in time.
- **Lost answer:** Today can show the won card before its reveal.
- **Wi-Fi login page or wrong server:** counts as no connection. The unsent day stays.
- **Unknown time zone name:** sign-in keeps the server's last one.
- **Fast swipes:** a fourth very fast one can be lost.
- **Killed during the flight:** a swipe is saved when the card has left, up to 350 ms after letting go (150 ms with reduced motion). A kill before that loses it.
- **Undo while JavaScript is blocked:** does nothing, because the key needs JavaScript. The swipe stays. A kill right after the tap (up to about 0.2 s) can miss the undo.
- **Key and swipe at the same instant:** can grade nothing, never two.
- **Undo:** not after the app was closed. With reduced motion the key has no time line. Not tried with a screen reader.
- **Test account on two phones:** the day's first sign-in rebuilds it, so the other phone's finish can be refused.
- **Reminder:** does not know a finish on another phone. Stops after three unopened days. Can be an hour late.
- **Every card owned:** the day gets no key in the week row. The streak counts it.
- **Card page, slow network:** the parts below the price poster wait for the answer. Until then the page ends at the poster.
- **Binder offline:** only the first page, newest first. Another sort shows the offline note.
- **Reduced motion:** a change needs a restart.
- **Clearing the app's storage:** loses an unsent day.
- **Start:** sometimes a moment of plain cream.
- **Emulator only:** with Wi-Fi off, requests hang after airplane mode until a restart, also in the starter.
