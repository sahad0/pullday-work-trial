# Decisions

Every requirement and its state: `REQUIREMENTS.md`.

## 1. What was fixed in the starter, and how it was found

Found by reading the code for each complaint in `KNOWN_ISSUES.md` and using the app. Results: release builds, emulator.

| Complaint | Cause | Fix | Result |
|---|---|---|---|
| "collection screen lags" | Each tile downloaded the full photo, 1 to 4 MB. | Small photos, pages of 100, recycling list. | Janky frames 11.5% → 3.2% |
| "swiping feels sticky" | The swipe ran on the JS thread and ignored speed. | Gesture and animation on the UI thread. | Short flicks counted: 0 → 4 of 4 |
| "graded two cards at once" | A card could be swiped again while flying out. | A touch catches it. Graded once, after it leaves. | Double swipe: 2 grades → 1 |
| "some cards are just blank" | A failed or slow photo left an empty tile. | A placeholder; small photos. | After a stopped fling: no photos → all |
| "names overlap at large font" | Fixed heights around text. | Text grows, up to a limit. | – |
| "slower the longer I use it" | Listeners were never removed. | Removed on close. | No gain shown: 221 → 217 MB |
| Interruptions | Answers only in memory, no server. | Each swipe saved at once. | Section 3 |

**Found in release testing** ([log](perf/TESTING.md)):
- A swipe right after a card flew out was lost: the touch area waited for JS.
- About 1 in 80 to 100 starts crashed inside Android's memory checker (a fault in Android and Hermes). We switched it off, losing its reports.
- A moving card's shadow was drawn in every frame. Now once: drawing thread 1715 → 985 ms.
- The splash came back in 11 of 30 signed-in starts, because its library shows a copy. Now Android removes its own (`plugins/with-system-splash-exit.js`): 0 of 40.
- In 11 of 34 starts the challenge was 8% too small: React Native can give the height without the system bars. Now `useSafeAreaFrame()`: 0 of 30.
- ESLint found about 15 effects with incomplete dependencies, all rewritten.

**Measured** on the last build ([all results](perf/RESULTS.md); bold is worse):

| | Starter | Ours |
|---|---|---|
| Janky frames: collection/challenge | 11.5%/3.6% | 3.2%/**4.5%** |
| Slowest 1% of frames: collection/challenge | 65/18 ms | 32/**34** ms |
| CPU time: collection/challenge | 6,210/1,650 ms | 3,510/**2,920** ms |
| Downloaded in 5 minutes | 1,772 MB | 15 MB |
| Cold start: first frame/first screen | 387/1,356 ms | **636/1,883** ms |
| Drawing memory after the challenge | 45 MB | **102 MB** |
| APK | 53.8 MB | **66.6 MB** |

Our challenge draws more, and its animations cost more but never wait for JS.

**Two costs we chose:**
- Three large cards are ready, one hidden, so the next photo is there and two fast swipes both count. Cost: graphics memory.
- On a cold start, Today's entrance waits 450 ms, or it would play under the splash. In a separate test the first screen came about 350 ms later than before.

## 2. What was built, in what order

Backend; app foundation; Today, Challenge, Reveal, Card; Binder; offline sending, reminder, developer menu; final looks; release testing. Commit `947e36f` is large: its files need each other.

## 3. The rules for day, clock and offline

**The server decides the day, the streak, the cards and the reward. The phone only shows them.**

- **Today** is the server's clock read in the user's time zone. It never goes back. A finish counts for the local day of the 8th swipe.
- **Phone clock changed:** online, nothing happens: the phone corrects itself by the server's time. Offline, a finish is never dated before its cards; a future day is refused.
- **Time zone, west:** the day does not go back. No second set of cards.
- **Time zone, east, a date skipped:** the skipped date gives no card and no count. The streak continues only if the next finish arrives while it is still the next day in the place the user left. So a fake time zone cannot repair a missed day.
- **Offline:** the phone holds one day of cards. Once loaded, the whole challenge works offline, and each swipe is saved at once. The finish is sent by itself later (known issue: section 10) and counts for its own day however late.
- **Today's card while offline:** not shown. Only the server picks it, so the reveal waits for its answer.
- **Order:** send the finish, reveal its card, then the next pull. Never more than one card waits.
- **Tried and removed:** downloading tomorrow's cards (a card could miss its reveal), and forgiving any time zone change within 48 hours (it brought back a missed day).

## 4. Backend choices

- **Supabase free plan:** the data is already Postgres, and one service has database, API and photos. The given `cards` table is unchanged.
- **The 8 daily cards** are a fixed shuffle: cards ordered by a hash of user + date + a server secret. Nothing to store, and nobody can guess another day. *At scale:* save the 8 ids on first request.
- **The streak is counted from the finished days, never stored.** A stored counter goes wrong when an offline day arrives late. *At scale:* a cached counter, rebuilt then.
- **Exactly one finish and one card:** the database key is user + day, and finish and reward are saved in one step. Each finish has an id made on the phone; after a lost answer the same id gets the same card. The won card stays on the phone until seen.

## 5. Platform capability: a daily reminder

One local notification a day, at a time the user picks, if the day is unfinished. It works closed and offline, without a push server. It stops after 3 days away. Permission is asked once, after the first reveal. Not a widget: native code per platform.

## 6. What was cut

A rich card page, a second offline day, a push server, a limit on wrong passwords.

## 7. Design choices

Bold and playful, one task per screen. Each rarity has its own colour and reveal. Text follows the system size, up to a limit. No dark mode or rotation.

## 8. Platform differences

| | Android | iOS |
|---|---|---|
| Tested | Emulator only | Not built |
| Reminder | Needs a channel; can arrive up to about an hour late | No channel; permission is asked only once |
| Storage | Uninstall deletes everything | The Keychain may survive an uninstall |

## 9. Contract changes

The starter's `contract.ts` is unchanged; additions are typed in `src/api/types.ts`.

- `GET /daily`: adds the server's time, the settings, and the reward when the day is finished.
- `GET /me`: adds `today`, `todayCompleted`, `bestStreak`, `onboarded`, `debugOffsetDays`.
- `Card`: adds `thumbUrl`, `largeUrl`, `placeholder`, `imageOk`.
- `POST /auth/login` accepts the time zone. `POST /daily/complete` returns `reward: null` when every card is owned.
- `GET /cards`: adds `order`, `filter`, three more sorts and a light `view=tile`. `GET /collection`: adds the day each card was won.
- New: `POST /auth/logout`, `POST /me/onboarded`, `GET /catalogue`, `GET /health`, the `/debug` routes.

## 10. What is still broken or not done

**Cheats no server can close** (each looks like an honest offline user):
- Opening the app, not playing, and later playing offline with the clock set back. It repairs one day at most.
- A challenge finished offline with the clock a day ahead can count for the next day. Nothing is gained.
- A faked time zone can bring tomorrow's card up to a day early, once.

**Known issue, emulator only:** with Wi-Fi off, requests hang after airplane mode until the app is restarted (5 of 5). The starter does the same: the emulator's modem leaves a dead connection open, and the network library keeps using it. A Pixel 7a recovers in seconds (3 of 3). On an emulator, keep Wi-Fi on.

**Not done:**
- No real phone (arm64) test, recording or APK hand-in yet.
- Not tested: iOS, a screen reader by ear, software rendering, the performance script outside Windows.
- The free Supabase project pauses after 7 unused days.

**Known limits:**
- Some starts show plain cream between the logo and the first screen. Status bar icons are light at first.
- 5 minutes do not rule out a slow leak.
- A key and a swipe at the same instant can grade nothing, never two.
- Clearing the app's storage loses an unsent offline day.
- A half-done challenge is lost if closed after midnight.
- Offline, the Binder has only the first page of each filter.
- Changing reduced motion needs an app restart.
- The debug routes are on in this test build.
