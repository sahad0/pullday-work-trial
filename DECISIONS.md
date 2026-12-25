# Decisions

Every requirement and its state: `REQUIREMENTS.md`.

## 1. What was fixed in the starter, and how it was found

Found by reading the code for each complaint in `KNOWN_ISSUES.md`, and using the app. Results: starter → ours, release builds, emulator.

| Complaint | Cause | Fix | Result |
|---|---|---|---|
| "collection screen lags" | Each tile downloaded the full photo, 1 to 4 MB. | Small photos, pages of 100, recycling list. | Janky frames 14.7% → 3.2% |
| "swiping feels sticky" | The swipe ran on the JS thread and ignored speed. | Gesture and animation on the UI thread. | Short flicks counted: 0 → 4 of 4 |
| "graded two cards at once" | A card could be swiped again while flying out. | A touch catches it. Graded once, after it leaves. | Double swipe: 2 grades → 1 |
| "some cards are just blank" | A failed or slow photo left an empty tile. | A placeholder; small photos. | After a stopped fling: no photos → all |
| "names overlap at large font" | Fixed heights around text. | Text grows, up to a limit. | – |
| "slower the longer I use it" | Listeners were never removed. | Removed on close. | No gain shown: 219 MB in both |
| Interruptions | Answers only in memory, no server. | Each swipe saved at once. | Section 3 |

**Found in release testing** ([log](perf/TESTING.md)):
- A swipe right after a card flew out was lost: the touch area waited for JS (`c82ce68`).
- About 1 in 80 to 100 starts crashed inside Android's memory checker, a fault in Android and Hermes. We switched it off and lose its reports.
- A moving card's shadow was drawn again in every frame. Now once: drawing thread 1715 → 985 ms (separate test).

**Measured** ([all results](perf/RESULTS.md); bold is worse):

| | Starter | Ours |
|---|---|---|
| Collection, slowest 1% of frames | 105 ms | 32 ms |
| Downloaded in 5 minutes | 1,700 MB | 15 MB |
| Cold start: first frame / first screen* | 373 / 1,247 ms | **531** / 1,118 ms |
| Challenge: janky frames* | 3.95% | 4.19% |
| Challenge: slowest 1% / CPU time | 20 / 1,770 ms | **31 / 2,550 ms** |
| APK | 53.8 MB | **66.6 MB** |

\* Ranges overlap. Our challenge draws more, and its animations cost more but never wait for JS.

## 2. What was built, in what order

Backend; app foundation; Today, Challenge, Reveal, Card; Binder; offline sending, reminder, developer menu; final looks; release testing. Commit `947e36f` is large: its files need each other.

## 3. The rules for day, clock and offline

**The server decides the day, the streak, the cards and the reward. The phone only shows them.**

- **Today** is the server's clock read in the user's time zone. It never goes back. A finish counts for the local day of the 8th swipe.
- **Phone clock changed:** online, nothing happens; the server's answers carry its time and the phone corrects itself. Offline, a finish is never dated before the day of its cards, and a day that has not started is refused.
- **Time zone, west:** the day does not go back. One long day, no second set of cards.
- **Time zone, east, a date skipped:** the skipped date gives no card and no count. The streak continues only if the next finish arrives while it is still the next day in the place the user left. So no real day was left empty, and a faked time zone cannot bring back a missed day.
- **Offline:** the phone holds one day of cards. Once loaded, the whole challenge works offline, and each swipe is saved at once. The finish waits on the phone, is sent by itself, and counts for its own day however late it arrives.
- **Today's card while offline:** not shown. Only the server may pick it, so Today says "saved." and the reveal plays when the server has answered.
- **Order:** send the finish, reveal its card, then the next pull. There is never more than one card waiting.
- **Tried and removed:** downloading tomorrow's cards too (two offline days meant a card without a reveal), and forgiving any time zone change within 48 hours (it brought back a missed day).

## 4. Backend choices

- **Supabase free plan:** the given data is already Postgres, and one free service covers database, API and photos. The given `cards` table is unchanged.
- **The 8 daily cards** are a fixed shuffle: cards ordered by a hash of user + date + a server secret. Nothing to store, the same 8 every time for that day, and nobody can guess another day. *At scale:* save the 8 ids on first request.
- **The streak is counted from the finished days, never stored.** A stored counter goes wrong when an offline day arrives late. *At scale:* a cached counter, rebuilt when a late day arrives.
- **Exactly one finish and one card:** the database key is user + day, and finish and reward are saved in one step. Each finish has an id made on the phone; after a lost answer the phone sends the same id and gets the same card. The won card stays on the phone until it has been seen.

## 5. Platform capability: a daily reminder

One local notification a day, at a time the user picks, on days not finished. It reaches the user while the app is closed, also offline, with no push server. It stops after 3 days away. Permission is asked once, after the first reveal. Not a widget: native code per platform.

## 6. What was cut

A rich card page, a second offline day, a push server, a limit on wrong passwords.

## 7. Design choices

Big, bold and playful, one thing to do per screen. Each rarity has its own colour and reveal. Text follows the system size, up to a limit. No dark mode or rotation.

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

**Cheats no server can close,** because each looks like an honest offline user:
- Someone opens the app, does not play, later sets the clock back offline, plays and sends that day. It repairs one day at most.
- A challenge finished offline with the clock a day ahead, and sent on that next day, counts for the next day. Nothing is gained.
- A faked time zone can bring tomorrow's card up to a day early, once.

**Not done:**
- No real phone (arm64) test, recording or APK hand-in yet.
- Not tested: iOS, a screen reader by ear, software rendering, the performance script outside Windows.
- The free Supabase project pauses after 7 unused days.

**Known limits:**
- The splash came back for one frame in 4 of 30 signed-in starts. Native fix not taken.
- 5 minutes do not rule out a slow leak. The emulator's memory total leaves out graphics memory.
- A key and a swipe at the same instant can grade nothing, never two.
- Clearing the app's storage loses an unsent offline day.
- A half-done challenge is lost if closed after midnight.
- Offline, the Binder has only the first page of each filter.
- Changing reduced motion needs an app restart.
- The debug routes are on in this test build.
