# Requirements checklist

Every requirement of the brief, in its order. **Done** means built and checked. **Partly** says what is missing. "Decisions 2" is section 2 of [`DECISIONS.md`](DECISIONS.md). "T" is [`perf/TESTING.md`](perf/TESTING.md), with the name of the section.

## Make what exists solid

| The brief asks | State | Where, and proof |
|---|---|---|
| Starter committed untouched first, full git history, small commits | Done. A few commits are large, such as `947e36f` | First commit `8e0f1db` |
| Rewrites are explained | Done | Decisions 2 |
| Find why the collection lags, swipes stick and interruptions go wrong, and fix it | Done | Decisions 1 and 2 |
| Investigate on a real Android phone | Partly. The causes were found in the code and on an emulator. A Pixel 7a came later, and found the sign-in jump and the swipe problems | T: "Earlier builds" |
| Before and after numbers on the same device | Done, on the emulator, with the build of the report (`final14`) | `perf/RESULTS.md` |

## The challenge

| The brief asks | State | Where, and proof |
|---|---|---|
| 8 cards a day, one at a time: left common, right rare, up holo | Done | `src/features/daily/`, `swipeRules.ts` |
| Every swipe is final, and the card shows whether you were right | Done, in another way: the word on top and the three keys show it at once, not the card. So fast swiping never waits. Since the requirement change, the most recent swipe can be undone for 3 seconds; the 8th swipe is final and completes the day | Decisions 2; T: "The final build" |
| Finishing counts, the score does not | Done | `daily/complete.ts` on the server |
| Follows the finger, respects a fast flick, can be caught and reversed | Done. Short flicks: 3 of 3 counted, starter 0 of 3 | `swipe.test.mjs`; `perf/RESULTS.md` |
| The way is visible before letting go | Done: the word and the key of that way | `TopWord.tsx`, `GradeKey.tsx` |
| A first-time user knows what to do | Done: an introduction, and a hand on the first card. With reduced motion a text | `onboarding/`, `SwipeHint.tsx` |
| A card is never graded twice | Done. In 6 tries of two fast swipes, never. The starter: in 4 of 6 | `swipe.test.mjs`, `saveAnswer` in `progress.ts` |
| A way to grade without swiping | Done: three keys, and actions for a screen reader | `GradeKey.tsx`, `SwipeDeck.tsx` |

## The reveal

| The brief asks | State | Where, and proof |
|---|---|---|
| One card you do not own, chosen by the server, added to the collection | Done | Server test 6 |
| A moment worth opening the app for; the card responds to touch | Done. Each rarity has its own reveal, and the card leans to the finger | `src/features/reveal/` |
| Saved exactly once, even if killed during the reveal | Done. Signing out before the reveal skips it, but the card stays won | Decisions 2; server test 1; tried on the emulator (T: "The final build") |
| Respects reduced motion | Done. A change of the setting needs an app restart | T: "The final build" |

## The collection

| The brief asks | State | Where, and proof |
|---|---|---|
| Full catalogue; owned in colour, the rest greyed out | Done: 1,993 cards | `src/features/collection/` |
| Search and sort | Done: by card or set name; five sorts | Server tests 10 and 11 |
| A tap opens a details page that looks right and loads fast | Done. Its load time was not measured on its own | `src/features/card/` |
| Smooth on a cheap Android, also flung hard and stopped | Partly. Good on the emulator: 2.97% janky frames, starter 10.02%. Not measured on a cheap phone | `perf/RESULTS.md` |
| A failed image shows a placeholder | Done | T: "Earlier builds" |

## Streaks, offline and interruptions

| The brief asks | State | Where, and proof |
|---|---|---|
| The streak grows each day, and a missed day resets it | Done | Server test 4 |
| A day is the user's local day; 11:58 pm counts for that day | Done: the day of the 8th swipe | `cardsDay.test.mjs`; server tests 2 and 5 |
| The phone's clock does not change the streak | Partly. True online. Offline, a clock set back can repair one missed day, and a clock set forward can count for the next day in an open challenge | Decisions 6; T: "Rare cases in detail" |
| The whole challenge works offline and counts once, for its day | Done. Emulator only: after airplane mode with Wi-Fi off, the app needs a restart to send it | T: "The final build"; `README.md`, "Testing offline on an emulator" |
| Explain what happens with today's card offline | Done | Decisions 2 |
| Killed, backgrounded or called: back to where they were, nothing lost or counted twice | Partly. After a kill the app opens on Today, and one tap goes on with the same card. A swipe is saved on the UI thread, so it also stays when JavaScript was blocked at the kill. A kill during the card's flight (up to 350 ms) loses that swipe. A half-done challenge is lost when it is closed and next opened after midnight, or when the user signs out. A phone call was not tried on its own | Decisions 2 and 6; T: "Blocked and killed", "The final build"; `progress.test.mjs` |
| Lost answers: exactly one finish and the right card | Done on the server. Losing exactly that answer was not tried on a phone | Server test 1, `retryPending.test.mjs` |

## The backend

| The brief asks | State | Where, and proof |
|---|---|---|
| A real server behind the contract, no mock | Done: Postgres and one function on Supabase | `backend/`, 13 test files |
| Reachable over the internet, running until the review | Partly. It is hosted, but the free plan pauses after 7 unused days, and nothing keeps it awake | Decisions 2 |
| The APK points at it | Done | `src/api/client.ts` |
| Server decides streak, daily card and collection | Done | Decisions 2 |
| Contract changes listed | Done | Decisions 3 |
| Five test accounts | Done. Each is rebuilt at the first sign-in of a day, unless a challenge was finished that day | Server test 9 |

## Platform capability

| The brief asks | State | Where, and proof |
|---|---|---|
| One capability that helps the daily loop, with a reason | Done: a daily reminder | Decisions 2 |
| It handles edge cases | Done for refused permission, restart, sign-out, late delivery and a finished day. It does not know a finish on another phone | `schedule.test.mjs`; T: "Earlier builds" |
| No native code that was not needed | Done: no native module, two small config plugins | Decisions 2, `plugins/` |

## Design and experience

| The brief asks | State | Where, and proof |
|---|---|---|
| Today, the reveal and the collection are redesigned | Done | Decisions 2, "Design" |
| Loading, empty, error and offline states on every screen that loads data | Done where they apply: Today, Challenge, Binder, Card | `StateView.tsx`, `EmptyBinder.tsx`, `SoftPoster.tsx` |
| Comfortable touch targets, readable contrast, labels for screen readers | Partly. 48 dp targets and labels are there, and small text has a contrast of 4.6:1 or more on the page. With TalkBack on, the main controls have labels and a double tap on a key grades (emulator). Not listened to by a person | `src/theme/`; T: "The final build" |
| Nothing clips at the largest font | Done at font scale 2.0 on the emulator and the Pixel, also the new key results. Some large words and the keys grow only a little | T: "The final build" and "Earlier builds" |
| Stretch: rich card page | Done: price of 13 weeks to slide through, copies, rarity, story and set. Emulator only | Decisions 2, "The card page"; `src/features/card/` |
| Stretch: second capability | Not done | - |

## Platform and tooling

| The brief asks | State | Where, and proof |
|---|---|---|
| Expo managed workflow, development builds | Done. `android/` is generated, not in git | `app.json`, `eas.json` |
| Tested on a real Android phone | Partly. Pixel 7a (Android 17): looks, sign-in, swiping, airplane mode, reminder. No performance numbers | T: "Earlier builds" |
| Runs on both platforms in principle; differences noted | Partly. The libraries support iOS, but it was never built | Decisions 4 |
| Obviously a test app | Done: "Pullday (test)", and TEST on the icon and splash | `app.json` |

## Performance evidence

| The brief asks | State | Where, and proof |
|---|---|---|
| A script for fling and stop, challenge and reveal | Done. 13 minutes for the starter, 15 for ours | `perf/run.mjs`, `perf/README.md` |
| Frames, memory and cold start, before and after | Done with the build of the report (`final14`). Better in the collection. Worse in the challenge and the cold start, with the reasons | `perf/RESULTS.md` |
| 5 minutes or more of use, with memory explained | Done. Also 30 minutes. Memory rises with each opened card page, from its animated parts. Two tries to clean up did not clearly lower the total. Not fixed: we wait for the library. Not known: how it goes on a real phone | `perf/RESULTS.md`, "What memory does"; Decisions 5 |
| Release builds, the device, the raw output | Done | `perf/results/` |
| Works on their emulator | Done on the same kind. It has 2,560 MB RAM, because the emulator raises 2 GB. The script ran only on Windows | T: "Limits of the method" and "Not tested" |

## Developer menu

| The brief asks | State | Where, and proof |
|---|---|---|
| Reachable in the handed-in build | Done: Settings with a test account, holding "pullday" on sign-in, or a link | `README.md` |
| Move the day for app and server | Done | `debug/routes.ts` |
| Show and change the server URL | Done | `ServerSection.tsx` |
| Reset today | Done | `DaySections.tsx` |
| Block JavaScript for 2 seconds | Done. It starts 1 second after the press. A swipe made during the block is saved once its card has left, also when the app is then killed | `blockJs.ts`; T: "Blocked and killed" |

## The trial and the hand-in

| The brief asks | State | Where, and proof |
|---|---|---|
| One requirement change during the trial | Done. Undo the most recent swipe before the day is complete: an Undo key, on for 3 seconds after each swipe. Tried on the emulator; not tried with a screen reader | Decisions 2 |
| APK | Done: `pullday-release-card-details.apk`, with the card details page, undo and the fix for lost swipes. The performance report was measured on an earlier build, `pullday-release-final14.apk`; the swipe screen was measured again with undo, and before and after the fix | The `card-details` release on GitHub; `requirement-change/performance/`; `perf/RESULTS.md` |
| README: app and backend from a fresh clone in under 10 minutes | Partly. The app took about 5 minutes on Windows, with the JDK set up and Gradle's downloads there. The backend was not timed, and it needs your own database | `README.md` |
| Script, results and traces | Done with the build of the report (`final14`). Raw output of the two official runs is in the repo, the other tests are not | `perf/` |
| DECISIONS.md, one to two pages | Done | `DECISIONS.md` |
| A 3 to 5 minute recording on a real phone, with a kill | Done on a Pixel 7a, by hand. Sent directly to the reviewers | – |
