# Test log: what we found and what we changed

This file was written during release testing. Each entry says what was tested, what was found, what was changed, and how it was checked. The numbers are in [`RESULTS.md`](RESULTS.md); this file is the story behind them.

**In a hurry?** Read "Official run", "Rare cases in detail" and "Still open after release testing". The rest is a log to look things up in.

Many numbers here are from separate, smaller tests: the crash counts, the splash recordings, the sets of 12 cold starts, and the before and after of single fixes. Their raw files are not in the repo. Only the raw files of the official run are.

**The order:** the test setup; what was found first (E1 to P3) and the fix list (R1 to R11); the official performance run; the pass on the device and what it led to (D1 to D12); the handed-in build and the memory run; the code review (Q1 to Q4); rare cases; what is still open; the performance script in detail.

States: **Fixed and checked**, **Fixed, check open**, **Open**, **Accepted**.

In P1 and in the fix list (R1 to R11), "final build" means the build of commit `6471dbc`. The app changed after that: see S1, I1, "Code review after release testing" and D1 to D12.

Four later builds have short names here. The APKs are called `pullday-release-<name>.apk`:

| Name | What it is |
|---|---|
| `final4` | An older build, used for many checks below |
| `final12` | Has the new Today. Used for the 30-minute memory run |
| `final13` | Also has the new swipe and the new key results |
| `final14` | The handed-in build, and the build of the official performance numbers |

## The test setup

| | |
|---|---|
| Emulator | API 34, Google APIs image (`system-images;android-34;google_apis;x86_64`, revision 14) |
| CPU cores | 2 |
| Screen | 1080x2400 at 420 dpi |
| RAM | Set to 2,048 MB. The emulator raises it to 2,560 MB (see finding E1). |
| Graphics | The PC's graphics card (`host`). Not measured with software rendering. |
| Builds | Release builds only: the starter (first commit) and ours. Both contain `x86_64` and `arm64-v8a`. |
| Real phone | Pixel 7a (Android 17, arm64), for the looks, the sign-in keyboard, swiping, airplane mode and the reminder (D2, D5 to D7, D10, D11). No performance numbers: the script opens Android's Settings for its control, and that was not allowed on a personal phone. |

How to create the same emulator: see [The emulator](#the-emulator).

## Findings

### E1. The emulator gives 2,560 MB of RAM, not 2,048

- **Found:** the device reported 2.42 GB after boot, with "2048" in its settings. The emulator log says `Increasing RAM size to 2560MB`.
- **Cause:** current emulator versions enforce a minimum RAM per Android version. For API 34 it is 2,560 MB. Starting with `-memory 2048` gives the same 2,560 MB (tested).
- **What we did:** nothing to the emulator. We measure at 2,560 MB and say so. An older emulator version may give a real 2,048 MB.
- **State:** Accepted.

### A1. A swipe right after a card flies out was lost

- **Found by:** reading every animation and gesture for work that waits for the JS thread, before the release tests. This matches the old testers' complaint "half my swipes don't register".
- **Cause:** one invisible touch area catches the finger, and it moves with the top card. When a card flew out, the touch area went off the screen with it. It came back only when the JS thread had run and React had drawn again. A finger put down before that touched nothing. On a fast phone the gap is a few milliseconds. On a slow phone it is longer, after every card. With the developer menu's "Block JS" it is up to 2 seconds.
- **Changed later:** the touch area does not move any more, and a card's grade can be final before it has left the screen. See D11. The rest of this entry is about the swipe before that.
- **Fix:** when a card lands off the screen, the UI thread itself points the touch area at the next card and moves it back to the middle. It no longer waits for JS. JS is still told about each grade, once and in order.
- **Checked on the development build:** two swipes inside one 2-second JS block both flew and the counter went up by exactly 2 afterwards; catching a flying card graded nothing; three fast presses on a grade button graded one card; a full challenge of 8 reached the reveal with one card won; after a kill at card 3 it resumed at card 4; with reduced motion all 8 were graded and none came back.
- **Found in review of the fix:** a grade button pressed while JS was busy, followed by a swipe of the same card, would have graded the next card when JS woke up. A press now carries the card it was pressed for and is dropped if the pile has moved on.
- **Known limits then:** a second swipe that starts less than about 150 ms after the first is not counted, because the first card is still flying (183 ms and more: both count). While JS is blocked, at most three cards can be swiped, because three are drawn. If the app is killed during a JS block, the swipes made in that block are not saved yet.
- **State:** Fixed and checked on the release build too (see P1), commit `c82ce68`.

### A2. In the introduction, a released card hung in the air while JS was busy

- **Cause:** the throw after release was started from the JS thread.
- **Fix:** the throw starts on the UI thread; JS only changes the step afterwards.
- **State:** Fixed and checked on the development build (`c82ce68`). On the release build the introduction works by finger and by key. The case with JS busy was only checked on the development build.

### A3. "Block JS" started too early to test anything

- **Found:** the block started 0.3 seconds after the press, while the menu was still closing. Nobody could reach a swipe or the reveal in that time, so the reveal would have looked frozen.
- **Fix:** the block starts 1 second after the press, and the menu says so.
- **State:** Fixed (`c82ce68`).

### A4. The Binder filter marker could stop at the wrong word

- **Cause:** two fast taps handled together compared against a value that had not changed yet.
- **State:** Fixed in code (`c82ce68`). The original fault could not be reproduced on a device, so the fix is not proven there.

### B1. How the "before" build was made

- The starter has no lockfile. A plain install picked a newer animation package that does not compile with this Expo version, so the two versions Expo recommends were installed instead (worklets 0.13.3, reanimated 4.7.1). The starter's own code uses neither. No source file was changed.
- Both builds use the same release settings: Hermes on, new architecture on, R8 minification on (the Expo default), resource shrinking off, both `x86_64` and `arm64-v8a` inside.
- **State:** Accepted.

### C1. Rare crash about one second after opening the app, on Android 14 emulators

- **Found by:** one crash in roughly 80 to 100 starts of the release build during the performance runs.
- **Cause:** Android 14 and newer switch on a memory checker, GWP-ASan, in about 1% of app starts. The checker itself crashes. It reported no memory error in the app: no use-after-free, no overflow, no double free. The crash is in Android's `libc.so`, function `android_unsafe_frame_pointer_chase`, called from `gwp_asan::GuardedPoolAllocator::deallocate`. At that moment Hermes (`libhermesvm.so`, 260318099.0.5) is compiling an animation function on the main thread (`evalInEnvironment`), on a separate stack that it made itself. The checker walks the stack to note who freed the memory, does not know this second stack, and reads a protected page. Worklets 0.13.3 sends these functions to Hermes as text at start, so other apps with Reanimated may have it too. Upstream has the same trace, still open: [reanimated #10960](https://github.com/software-mansion/react-native-reanimated/issues/10960) and [hermes #2225](https://github.com/meta/hermes/issues/2225).
- **Fix:** the checker is off for this app: `android:gwpAsanMode="never"`, set by `plugins/with-gwp-asan-off.js`. No fixed version was found for Expo SDK 58.
- **Not chosen:** compiling the animation functions when the app is built (`hermesBytecode` in the Worklets Babel plugin). It also stops the crash with the checker on, which proves the cause. But it is marked experimental, the JS bundle grows from 4.3 to 6.1 MB and the APK from 66.6 to 68.5 MB, and the first draw came about 80 ms later (an estimate, because the emulator got slower during that run). Not every screen was tested with it.
- **Checked:** crashes on the review emulator, with the checker forced on in two ways:

| Build | Forced by Android's compat switch `GWP_ASAN` | Forced by the debug property | Normal starts |
|---|---|---|---|
| Before | 10 of 10 | 5 of 5 | 1 in about 80 to 100 |
| Animations compiled at build time | not run | 0 of 20 | |
| Checker off (chosen, final APK) | 0 of 20 | 20 of 20, on an earlier build with the same setting | 0 of 10 |

- **Why the property still crashes it:** Android lets the property `libc.debug.gwp_asan.process_sampling.<app>` win over the manifest. It can only be set by hand with `adb`. The compat switch respects the manifest, so it is the fair test.
- **What stays:** the fault in Android and Hermes is still there. With the checker off, nothing walks that stack, so it cannot crash the app this way. The price: this app no longer gets GWP-ASan reports about real memory errors. The checker was not tested on a real arm64 phone. Remove the plugin when the upstream issue is fixed.
- **State:** Fixed with a workaround, commit `1994d9f`.

### S1. A flicker when the splash screen goes away

- **Found by hand.** Then checked frame by frame in recordings of 28 cold starts, 14 signed in and 14 signed out. This is the first set of "before" recordings.
- **What was seen:** in 1 of 14 starts signed in and 1 of 14 signed out, the whole screen turned near-white (`#F9F9F9`) for one recorded frame. Then the splash came back and faded. No wrong screen was shown and nothing jumped.
- **Cause:** when Android hands the splash over to the app, there can be a moment when neither the splash nor the first screen is drawn. Then the colour of the window shows. The splash is cream, but the window had the near-white colour of the Android theme. It is not a re-render.
- **Fix:** `"backgroundColor": "#FCF5EA"` in `app.json`, so the window is cream too.
- **Checked:** 28 more recorded starts, 14 and 14: no near-white frame. The same empty moment happened once, signed out, and it was cream. These recordings were made on a build that also had the R7 setting. The app does not have that setting now, and it also has `duration: 0` (below). For the cold start time, see P1.
- **A second flicker, found later:** in some starts the first screen (mostly Today) is there for one or two recorded frames, sometimes up to four. Then the full splash comes back, and only then it goes away. This is probably what was first seen by hand.
- **Cause, proven on the emulator (Android 14):** `expo-splash-screen` always sets an exit listener (`SplashScreenManager.kt`, line 44). Android 12 and newer then gives the app a copy of the splash and hides its own. We recorded Android's window layers in 10 starts. In the 3 starts with the flicker, Android's own splash was hidden 60 to 80 ms before the app's frame with the copy came. In that time the first screen shows. Then the copy comes: that is the splash that "comes back".
- **An overlap, on every start:** the logo faded for 400 ms on top of the first screen while Today's cards were already moving in.
- **What we tried first:** every recording was checked frame by frame. This is a second, separate set of recordings, also for the "before" build: 15 starts, not the 28 above.

| Build | Splash came back, signed in | Splash came back, signed out |
|---|---|---|
| 400 ms fade (the default, before) | 3 of 10 | 0 of 5 |
| 150 ms fade | 5 of 10 | 0 of 5 |
| No fade, `duration: 0` (chosen at first) | 0 of 10, then 4 of 20 on a later build: 4 of 30 | 1 of 10 |
| Hide after the first layout and one more frame, 150 ms fade | 5 of 10 | not recorded |
| Hide after the first layout and one more frame, no fade | 2 of 10 | not recorded |
| Test only: Today without its entrance animations, 150 ms fade | 2 of 10 | not recorded |
| Test only: Android removes the splash itself | 0 of 10 | not recorded |

- **Fix:** Android removes its own splash, so there is no copy. `plugins/with-system-splash-exit.js` clears the listener in `MainActivity` on Android 12 and newer. The newest version of the library for SDK 58 has no option for this. Expo added one in SDK 59 ([PR 55193](https://github.com/expo/expo/pull/55193)). `duration: 0` stays for Android 11 and older.
- **Status bar icons:** while its splash goes away, Android takes their colour from the splash theme, and the default is white. The plugin sets dark icons there. After that they never turned light again when the splash left. They are still light for the first moment of the splash. Known, accepted.
- **Counts:** before and after were recorded in turns on one boot, and a script checked every frame. "All changes" also has the native fonts (R4), I1, and the session that is read before the first render. Its last 21 signed-in starts were recorded after the others, not in turns.

| Splash came back | Signed in | Signed out |
|---|---|---|
| Before | 11 of 30 | 0 of 15 |
| Only this fix | 0 of 40 | 0 of 20 |
| Before, second boot | 5 of 20 | 0 of 10 |
| All changes | 0 of 40 | 0 of 20 |
| All changes and the entrance below (the next build) | 0 of 32 | 0 of 10 |

- **Counted again later:** 0 of 40 in the full device pass (four sets of 10 starts), and 0 of 10 on `final4`.
- **No white frame** in any start of the table. Signed out, the flicker was not seen before the fix either, so those rows prove no gain.
- **The price, a plain cream moment:** Android fades the logo out first and then shows the app. In some starts the screen is plain cream in between. Only this fix: 11 of 40 signed in (longest 300 ms), 14 of 20 signed out (352 ms). Before: 2 of 30 (490 ms) and 0 of 15. All changes, signed in: 2 of the first 19 starts (403 ms), and 8 of the later 21, on a slowed emulator (728 ms). Signed out: 1 of 20 (425 ms). With the entrance below: 1 of 32 signed in (165 ms), 2 of 10 signed out (631 ms). Known, accepted.
- **The entrance of Today played below the splash:** on an unfinished day it was already over when the splash was gone. Android's fade takes a fixed 349 ms, and the app gets no signal at its end without the listener. So on Android 12 and newer the entrances wait until 450 ms after the first render (`src/utils/splashLeft.ts`). Anything shown later does not wait.
- **The price of the wait:** the first screen is complete later. On an unplayed day, each build after its own cold boot, it was there after 1373 ms (1081-1586) on the build of `6471dbc` and after 1720 ms (1523-2090) on `final4`: about 350 ms later. First frame: 568 and 699 ms. `final4` has the other changes of the start too, so the wait may not be all of it.
- **Its limit:** the 450 ms are Android's 349 ms and about 100 ms from the first render to the first frame. The 100 ms are an estimate. On a slow phone the entrance can still start under the fade.

| Build with the entrance wait | Starts | First moving part, after the logo is gone |
|---|---|---|
| Finished day | 22 | 100 to 200 ms, median about 140 ms |
| Missed day, not finished | 10 | 133 to 449 ms, median 334 ms |

- In none of the 32 starts did anything move while the logo was visible. The missed day waits longer than needed in half of the starts. The reason is not known. Coming back to Today and the arrival after signing in looked the same as before, one recording each.
- **State:** Fixed on the emulator. Not counted on a real phone. Not tested: Android 13 and older, iOS.

### I1. The won card was blurred before its photo came

- **What was seen:** on every cold start of a finished day, the won card on Today showed its blurred placeholder first.
- **Cause, from reading the code, not measured by itself:** the app loaded today's eight large photos again at every online start. On Android, `Image.prefetch` of `expo-image` uses Glide, and Glide reads photos from the disk on one thread (`GlideExecutor`). The small photo of the won card waited behind the eight large ones.
- **Fix:** `usePhotosReady` loads no photos when the day is finished.
- **Checked:** online cold starts, account `done@pullday.test`, build with all changes of S1. Not checked again: that an unfinished day still has all photos offline.

| | Starts with the blur | Frames with the blur |
|---|---|---|
| Before | 20 of 20 | 1 to 25, up to about 0.9 s |
| After | 1 of 40 | 1 (41 ms) |

- **State:** Fixed.

### P1. The result of the fix list on the final build

The build has R1, R2, R3 and the splash change. The main result: the drawing thread (RenderThread) needs 985 ms for a challenge instead of 1715 ms. Challenge: 6 runs each, on one boot, in the order before, after, after, before. The emulator was equally fast at the start and the end (control p90 17 to 18 ms). Medians, with the lowest and highest run:

| 8 swipes | Before | After |
|---|---|---|
| RenderThread | 1715 ms (1670-2000) | 985 ms (930-990) |
| UI thread | 1140 ms (1120-1150) | 1045 ms (1040-1060) |
| JS thread | 400 ms (370-420) | 420 ms (400-440) |
| Whole-app CPU time | 3975 ms (3930-4120) | 2765 ms (2710-2780) |
| Frame time p90 | 27.5 ms (25-30) | 22 ms (22-24) |
| Janky frames | 5.9% (5.5-7.6) | 5.2% (4.0-5.8) |
| Memory without graphics (PSS) | 173 MB (172-175) | 177 MB (175-178) |

- **Janky frames:** the runs overlap, so this is not a clear gain here.
- **The reveal after the challenge:** no change. RenderThread 1750 ms before, 1720 ms after.
- **Cold start:** no clear change. 12 starts each, taken in turn on one boot. First frame 598 ms before, 610 ms after. Until the content is there: 1706 ms (1479-2536) before, 1582 ms (1195-2141) after. The runs overlap, both builds got slower in the last round, and the "before" build always went first in a round.
- **An earlier cold start run was thrown away:** the same build went from 643 to 810 ms during it.

Checked with scripts that send touches to the same build (`adb`), not by hand. This was the swipe before D11:

| Check | Result |
|---|---|
| Slow drag, short quick flick, grade key | Each counted once |
| A short slow drag | Not counted, the card goes back |
| A flying card is caught and brought back | 3 of 3, nothing counted |
| Two swipes while JS is blocked | Both counted, 2 of 2 tries |
| A grade key, then a swipe of the same card | One grade: 5 of 5, and 3 of 3 while JS is blocked |
| A key and a swipe started at the same moment | Never two grades. Often one, sometimes none, in the build before too |
| App killed at 3 of 8 | Goes on at 3 of 8, and the reveal comes after the 8th |
| Reduced motion: full challenge and reveal | Works. The card fades as one picture |
| Binder: fling, search, the three filters, open a card and go back | Works |
| 20 cold starts | No crash |

- **Not checked in this test:** a real phone, iOS, graphics memory (`meminfo` reports 0 on the emulator), dragging the reveal card, the introduction, and a screen reader.

### P2. Fewer renders in the challenge

- **Idea:** every answer draws the screen again, also the cards of the pile that did not change. `memo` on `HeldCard` skips them.
- **Result:** no gain. JS thread 400 ms (390-420) before and 395 ms (370-410) after, 6 runs each on one boot.
- **State:** Removed.

### P3. The performance script after the first official run

- **adb:** the script now finds it on Windows, macOS and Linux.
- **A slowed device:** the control (scrolling Android's own Settings) is compared after every path. The report marks results that were measured while the device was slow. With `--stop-when-slow` the run stops there.
- **A path where every run fails** now ends with an error. Before, it only left an empty result.
- **State:** Written to run on macOS and Linux, tested on Windows only.

## What runs where (from the code audit)

| While the JS thread is blocked | Result |
|---|---|
| A swipe in progress | Follows the finger, flies out, the next card slides in |
| The grade of that swipe | Saved once, after the block |
| The reveal's turn, all rarities | Plays to the end; the button appears after the block |
| The flame, the rolling streak number, the card tilt | Keep moving |
| A fling in the Binder | Keeps scrolling; new rows are blank until JS is back (rows are made by JS, as in any React Native list) |
| Any tap on a button, a tab or Back | Waits for JS |

This table is from reading the code. On the release build, P1 checked one part of it: two swipes while JS is blocked both fly and both count once. The other lines were not checked there. The swipe was changed after that (D11).

## Open questions, and what the numbers answered

- **The flame on Today** updates the screen on every frame for as long as Today is open. Still open: Today was not measured on its own, and the flame was not changed.
- **Moving card shadows** are blurred shadows that move or scale. Answered for the swipe deck and the result card: they did cost a lot, and are now drawn once (R1, P1). Still open for the introduction and the waiting reveal card.
- **The holo reveal** covers the whole screen. Answered for the emulator: median 1.7% janky frames on `final4`, and it needed the most CPU time of the three previews. The official run measured only the real reveal of that day: 2.02%.

## Found during release review: fix list

The trial run showed that our challenge costs more than the starter's, and that our first screen comes later. This list says what we did about it. Each idea was first checked against our code and the source of the libraries. "Measured" means a number from the trial run. "Code" means it was read, not measured.

**How we measured:** each test had its own new "before" run, with the same build settings as the "after" run. The trial numbers were not good enough, because other work was running on the PC. R2 and R3 were changed together, and R5 was tested on top of R4. R6 and R7 were in one build too.

| Id | What was found | How | Fix, or idea | Risk | Check | State | Result |
|---|---|---|---|---|---|---|---|
| R1 | A moving card is drawn from zero on every frame. Its blurred shadow (`boxShadow`) and round clips cannot be reused while the card is turned. Trial, 8 swipes: RenderThread 1780 ms against 890 ms. That the cards cause this difference is likely, not proven. | Measured and code | We made two test builds: one without the shadow, one with the fix. The fix: `renderToHardwareTextureAndroid` on the top card, the card behind it, and the result card while it is shown. Android then draws the card once and only moves the picture. The view gets empty space around it, because the picture is cut off at its edges. | About 7 MB of graphics memory for each card, about 21 MB at most on the test screen. A cut-off shadow if the space is too small. | `--only challenge`: RenderThread and whole-app CPU time, janky frames, p90. Compare screenshots with a turned card. Graphics memory on a real phone, because `meminfo` reports 0 on the emulator (not done). | Done, `ade461d` | On the final build: RenderThread 1715 to 985 ms (P1). First test, 6 runs each on one boot: RenderThread 1940 to 1045 ms, whole-app CPU time 4245 to 3015 ms, p90 31.5 to 23.5 ms, janky frames 8.2 to 4.8%. The gain in janky frames was not confirmed on the final build (P1). Without any shadow (3 runs) the RenderThread needed 1300 ms, so the shadow is about a third of that time. Screenshots of a resting and a turned card look the same and the shadow is not cut off. The 7 MB is an estimate. Android's own count of drawing memory (`gfxinfo`) did not go up: 107 to 108 MB without the fix, 99 to 109 MB with it. |
| R2 | The third card of the pile cannot be seen, but its position is calculated and sent on every frame. | Code | In `useDeckCard`, return only `opacity: 0` for a card further back than the one behind. | Very low. When it becomes the card behind, it gets its opacity and position in the same update. | `--only challenge`: UI thread CPU time. Two fast swipes: the third card must appear in the right place. | Done, `6471dbc` | Measured together with R3, 6 runs each: UI thread 1170 to 1115 ms, about 5%. Small. No clear change in janky frames, p90 or whole-app CPU time. |
| R3 | The three grade keys send their position on every frame, also when it did not change. Reanimated compares the `transform` list by reference, and every calculation makes a new list. | Code | In `GradeKey`, calculate the lift in `useDerivedValue`. An unchanged number then stops there. | Very low. | `--only challenge`: UI thread CPU time, together with R2. The keys still lift, sink and get pale. | Done, `6471dbc` | See R2. The two were not measured one by one. |
| R4 | The three fonts are loaded by JS after the first render, and the app shows nothing until then. | Code | Put the three font files in the app with the `expo-font` config plugin, for Android. Expo recommends this. Later also for iOS, and `useFonts` is removed. iOS uses the PostScript names inside the files: `Poppins-Medium`, `Poppins-Bold`, `Poppins-ExtraBold`. | Low. Needs a new native build. The app gets up to 0.5 MB larger. | `--only coldstart`: "Main element of the first screen is drawn". Not `TotalTime`, see R10. The text must look the same. | Done: Expo's recommended setup, no measured gain | 12 starts each, taken in turn, until the content is there: 1741 ms (1378-2388) before, 1760 ms (1500-2160) after. That was with `useFonts` still there. All three weights are drawn on sign-in, Today (also at font size 2.0), Binder, card page and challenge. The iOS names were read from the files. Not run on iOS. |
| R5 | The saved login is read only after the first render. | Code | Start `loadSavedSession()` when the root layout file loads, next to `preventAutoHideAsync()`. It then runs while React starts. | Low. The app still waits for the answer, so the wrong screen is never shown. | `--only coldstart`: the same row as R4. Start signed in, signed out, and with an unfinished introduction. | Removed: no gain. Later replaced | Together with R4, in the same test: 1769 ms (1521-2046). Later the login is read before the first render, so the app needs no loading state and does not hide the splash itself. That was for simpler code, not for speed. |
| R6 | The splash is cream, but the window behind the app has the near-white colour of the Android theme. It can be seen for a moment if the splash starts to fade before the first screen is drawn. | Code. The flash itself is not proven. | Set `backgroundColor` to `#FCF5EA` in `app.json`. `expo-system-ui` is already installed and uses it for the window. | Very low. Needs a new native build. | Record the screen during 10 cold starts and look at each frame while the splash fades. | Done, `80c3122` | The flash is real: 2 of 28 starts before, 0 of 28 after. The cause is in S1, and it is not the start of the fade. |
| R7 | The theme does not ask for dark status bar icons. JS does it when the first screen is there, so the icons can change from light to dark at that moment. | Code. Not seen on a device. | Add the `expo-status-bar` config plugin with `style: "dark"`. | Very low. Needs a new native build. | The same recording as R6. | Dropped | In 28 recorded starts the icons never changed when the first screen came. They change at the start of the splash, up to about half a second after it fills the screen. With the plugin, light icons were still seen in 12 of 28 starts (before: 15 of 28), so it does not solve that. |
| R8 | A hidden copy of the top card waits to be the result card. The idea was to add it 350 ms later. | Code | None. It would move the work, not remove it. A fixed wait can also hit the next swipe, and the photo could then appear late. | | | Dropped: a timer is not a real fix, and no measurement shows that this copy costs frames. | |
| R9 | Reanimated has a setting (`ANDROID_SYNCHRONOUSLY_UPDATE_UI_PROPS`) that moves views without React Native's normal update. It could lower the UI thread time. | Code and the Reanimated docs | None. The docs warn that a `Pressable` inside a moving view can lose its press. We have these: the reveal card and its two buttons, the sign-in form and its button, the "today's card" corner, and Today's button right after signing in. | | | Known cost: it changes touch in the whole app, and the reveal card moves all the time while it waits for a tap. | |
| R10 | Two notes in the report are wrong or missing. Today's button has no entrance animation on a signed-in start. At that time the splash faded for 400 ms in both builds, and "Main element is drawn" includes that fade. In the trial, `TotalTime` ended long before our first screen was there, so it does not show our start work. | Trial raw files and code | Correct the text in `README.md` and `report.mjs`. | None. | Read the new report. | Done | Our splash does not fade any more (see S1), but the starter's still does. The new text says so, because it helps our time for "Main element is drawn". |
| R11 | Other work at the start: the reminder is planned again, `/me` is asked when it is older than a minute, and today's photos are checked. | Code | None. It starts after the first render, does not hold back the splash, and is needed. Calls for the same data share one request. | | | Dropped: no measured cost. | |

## Official run

26 December 2026, 05:22 to 05:54 (IST). The starter and the handed-in build, one after the other on the same emulator, each after a cold boot. One run of the script for each build, with its normal counts: 3 measured runs of `fling` and `challenge`. It took 13 minutes for the starter and 15 for ours. This is the only run in [`RESULTS.md`](RESULTS.md), and its raw files are in the repo. It replaced two earlier official runs of 25 December, on older builds.

| | Starter | Ours |
|---|---|---|
| Collection: janky frames | 10.02% (8.26-11.5) | 2.97% (2.96-3.23) |
| Collection: frame time p50 / p90 / p99 | 20 / 32 / 61 ms | 22 / 26 / 32 ms |
| Collection: CPU time, whole app | 6360 ms (6120-6400) | 2990 ms (2950-3020) |
| Collection: downloaded per run | 64 MB | 0 MB |
| Challenge: janky frames | 3.68% (3.27-3.92) | 4.09% (4.08-4.31) |
| Challenge: frame time p50 / p90 / p99 | 16 / 18 / 18 ms | 16 / 21 / 31 ms |
| Challenge: CPU time, whole app | 1590 ms (1510-2010) | 2390 ms (2380-2460) |
| Two fast swipes, the second on the next card | One card in 2 tries, the same card twice in 1 | Two different cards in 3 of 3 |
| Two fast swipes, the second on the flying card | The same card twice in 3 of 3 | The finger catches the card, one grade, in 3 of 3 |
| Short fast flick counts | 0 of 3 tries | 3 of 3 tries |
| Cold start: first frame | 400 ms (337-444) | 586 ms (543-729) |
| Cold start: first screen is drawn | 1258 ms (1122-1369) | 1678 ms (1650-1722) |
| 5 minutes: memory in the last minute | 204 MB | 229 MB |
| 5 minutes: downloaded | 1,698 MB | 1 MB |
| APK | 53.8 MB | 66.6 MB |

- **The challenge is a little worse than the starter's.** Ours draws more and moves it on the UI thread. That is the likely reason, not a proven one. The starter's swipe runs on the JS thread, which had little else to do in this test. It also loses or doubles swipes, and no frame number shows that.
- **The cold start is slower.** The first frame is likely later because the app is larger. We did not measure the cause. The first screen also waits for the end of the splash (S1).
- **Why ours downloads almost nothing:** the warm-up already saved the small photos on the phone. The starter also had a warm-up, but it loads the full photos again.
- **The 5-minute run shows only the first part of our memory curve.** The rest is in [Memory in a long run](#memory-in-a-long-run).
- **Compare the two columns, not two runs.** The same APK of ours (`6471dbc`) needed 920 ms of UI thread time for the challenge one morning and 1050 ms the same evening.
- **Control:** Android's own Settings had a p90 of 17 to 19 ms in the starter's run and 17 ms in ours. So the emulator kept its speed.
- **Log:** no crash and no JS error in either run.

## Full device pass on the release build

The whole app was tried again on the emulator described above (API 34, 2 cores, RAM set to 2 GB). **This full pass was on `pullday-release-final2.apk`.** It led to the fix of D1, the page size. That fix is the only code difference to `final4`:

| Build `final4` | |
|---|---|
| File | `pullday-release-final4.apk` |
| Size | 66,616,218 bytes |
| SHA-256 | `86fdc949725b94fca602f1e8128f11dd15cb35dc5aac2e32afb9ea82112b1bcd` |

**Repeated on `final4`:**

| Part | Result |
|---|---|
| 30 cold starts into the challenge | 0 small pages (D1) |
| 10 signed-out starts | 0 small pages (D1) |
| A full challenge, 4 swipes and 4 keys, then the reveal | Passed |
| The Binder | Passed |
| 10 starts for the splash | It came back in 0 (S1) |
| Screenshots of every screen, before and after the fix | Look the same |
| A whole performance run | No crash and no JS error in the log |

**The full pass, on `pullday-release-final2.apk`:**

| Part | What passed |
|---|---|
| Start | The splash does not come back (S1). 20 of 20 cold starts stayed open |
| Sign-in | A wrong password is explained. Three taps send one request |
| Introduction | By finger and by key |
| Challenge | Every swipe and key counted once, also during a 2-second JS block. A flying card can be caught. After a kill it goes on where it was |
| Reduced motion | Works |
| Font scale 2.0 | Nothing overlaps. One long set name ends in "..." on the card page |
| Offline finish | Sent once, and the reveal opens by itself |
| Reveal | The three previews |
| Binder | Filters, search, sort, loading more after being offline, the placeholder for a broken photo, the card page |
| Reminder | Works |
| Developer menu | Works, also the 2-second hold on the logo (changed later: D5) |
| Slow network | Sign-in, Today, challenge, sending the finish, Binder, card page, developer menu. For the reveal see D3 |

- **Log:** no crash, no "app not responding" and no JS error in the whole pass.
- **Not run:** an account that owns every card, because we have none. Signing out while the reminder question is open, because the screens do not allow it.
- **Cannot be seen from outside:** that a broken photo is tried exactly one more time.

### D1. The challenge page was sometimes about 8% smaller

- **What was seen:** an empty band under the keys. The sign-in picture, the card photo on the card page and the reveal had the same fault.
- **Cause, proven with a build that logged both values:** when JS asks React Native for the window size before the activity is known, Android answers with the height without the system bars. Here that is 838.5 dp instead of 914.3 dp. The wrong value stays for the whole life of the app's process. `useSafeAreaFrame()` gave 914.3 dp in 24 of 24 starts.
- **Fix:** the height now always comes from `useSafeAreaFrame()` of `react-native-safe-area-context`. Its docs call it an alternative to the Dimensions module. Changed in `Page.tsx` (`usePage`), `usePageFit.ts`, `CardView.tsx`, `ResultCard.tsx` and `useSwipeCard.ts`.

| Small page | Cold starts on the challenge | Signed-out starts |
|---|---|---|
| An older build | 8 of 20 | not counted |
| Before the fix | 11 of 34 | 2 of 10 |
| After, on `final4` | 0 of 30 | 0 of 10 |

- **Also checked:** screenshots of the other screens look the same as in a start that was right before the fix.
- **State:** Fixed on the emulator. Not counted on other screen sizes, other Android versions or a real phone.

### D2. On the emulator, after airplane mode on mobile data, requests hang until the app is restarted

- **What was seen:** airplane mode on and off again. Then every request waits the full 15 seconds, three times. The Binder says "You're offline", because React Native reports this as a general network error. In one run we waited almost 4 minutes, and only a restart of the app helped.

| Emulator | Requests hang |
|---|---|
| Wi-Fi off, ours | 5 of 5 |
| Wi-Fi off, starter | 5 of 5 (its pictures stay empty) |
| Wi-Fi on, ours | 0 of 5, back in about 1.8 s |

- **Cause:** OkHttp, the network library under React Native, keeps using its old HTTP/2 connection. That connection belongs to the mobile network that is gone. Normally Android closes such connections when the address of the network is removed. The emulator's modem keeps the address. When we removed the address by hand, the app worked again in 3 of 3 tries, after about 0.2 s.
- **Not our code:** the starter does the same.
- **Real phone: it does not happen.** Pixel 7a, Android 17, Wi-Fi off, the same build: mobile internet was back about 4 s after airplane mode was switched off. A list that was not loaded yet came within 4 s (2 of 2), and a request cut by airplane mode had its answer within 9 s (1 of 1).
- **If you test this on an emulator:** keep Wi-Fi on, or restart the app after airplane mode. With Wi-Fi on it comes back by itself.
- **The fix we would try:** an OkHttp `pingInterval`, set with `OkHttpClientProvider.setOkHttpClientFactory` in a small config plugin. A dead connection should then be dropped within seconds. Not built and not tested.
- **Why not now:** it is native code, and the real phone we tried does not have the problem.
- **State:** Open, known issue.

### D3. On a very slow network, the reveal turns over to a blurred card

- **What was seen:** 2 of 2 tries with the emulator's "edge" network and nothing saved on the phone. At one point only about 4 KB came in 10 seconds. The card turns, shows its blurred placeholder, and the photo comes when it has loaded.
- **On a normal network** the photo is there.
- **State:** Accepted.

### D4. Smaller things, not changed

- Switching to a Binder filter that is already on the phone fades the cards out and in again.
- Retry on a finished day shows the skeleton of an unfinished day for a moment.
- Today's error screen does not load again by itself after a switch from mobile data to Wi-Fi.
- The Binder shows the won card before the reveal was watched.
- The keyboard covers most of the "Clear search" button.
- When a link opens the developer menu, an open reminder question stays on top of it.
- React Native writes two messages to the log at the start: "Could not find generated setter" and "Race between StateWrapperImpl destruction and updateState". We saw no effect.
- **State:** Accepted.

### D5. Two changes after the pass: the hint plays once per phone, and Settings opens the developer menu

- **Hint hand:** it was saved for the user, and signing out, "Reset today" and "Reset account" delete the user's files. So the hand and the card's nudge played again after each of them. Now it is a setting of the phone. Only changing the server clears it.
- **Developer menu:** a row in Settings opens it, for accounts that end with `@pullday.test`. The hold on Today's logo is gone. The hold on the word "pullday" of sign-in stays, so a signed-out tester can still change the server. The link stays.
- **Not in the measured numbers:** the hint ends about 2.8 s after the challenge opens, and the script starts counting frames after 3 s and two reads of the screen.
- **Checked on the emulator, on `pullday-release-final6.apk`:** the row (a button, 48 dp high, not clipped at font scale 2.0) opens the menu; Close and Back return to Today with the sheet closed; holding Today's logo does nothing; the hold on sign-in and the link still work; a fresh install shows the hand once, and not after "Reset today" or with another account; a full challenge, the reveal, the Binder; 5 cold starts (the splash did not come back, the page had its full size).
- **Checked on a Pixel 7a (Android 17, arm64), on a build before these two changes:** install, sign-in, Today, the Binder, and airplane mode (D2).
- **Not checked:** that the row is hidden for an account outside `@pullday.test` (no such account exists), iOS.

### D6. The sign-in form jumped with the keyboard

- **What was seen,** by hand on a Pixel 7a: the form jumped 90 px when the eye of the password was pressed, and when moving between Email and Password.
- **Cause, measured on the phone:** Gboard is 883 px high for an email and 972 px for a hidden password, because it adds a row of numbers. Showing the password made it a normal text field, so the keyboard went back to 883 px.
- **Fix:**
  - A shown password uses the `visible-password` keyboard, which has the same height as the hidden one. It is set just after `secureTextEntry`: when both change in one render, React Native on Android cancels it. This needs one `eslint-disable` line in `usePasswordEye.ts`.
  - The form has one place while the keyboard is open: the measured keyboard height, and spare room of one row of keys (`MIN_TOUCH`). No keyboard height is written in the code. The fields scroll when they do not fit, and the button stays.
  - A tap next to the form closes the keyboard.
  - The old error of the server goes away on a new try or an edit.
- **Checked on the Pixel 7a:** 0 px of movement for the eye and for switching fields, with and without errors. A tap outside closes the keyboard. The errors for a wrong password, empty fields and no internet are not clipped. At font scale 2.0 nothing is clipped.
- **Not checked:** a phone of 360x640 dp with the keyboard open (the emulator did not show its keyboard), other keyboards than Gboard, TalkBack, iOS.
- **Known, small:** Gboard sometimes shows a banner once, which makes it taller. After that the form keeps the larger room until the app restarts.
- **State:** Fixed and checked on the Pixel 7a, commit `981db27`.

### D7. Today was redrawn around one tilted poster

- **Why:** the states of Today did not look like one screen.
- **What was built:**

| State | What it shows |
|---|---|
| Daily pull, first pull | A yellow poster with the title in giant words and two card backs |
| Missed day | The same poster with "fresh start", and the best streak on a card |
| Card not revealed, day not sent | The violet poster of the finished day, with a large face-down card |
| Loading | The poster in soft colours, in the place of the yellow one |
| Streak | A tap opens a sheet with the best streak |
| Week | A row of letter keys. A missed day is a dashed key, not red |

- A half-done day ("Resume pull") keeps its own layout. The pale oval behind the streak is gone.
- **Review before the build,** by a separate reader: 13 findings, 3 of them must-fix, all fixed. The soft loading art showed for 1.5 s under the violet poster and inside the streak sheet. And the places where the cards land after signing in came from a height that shrinks while the keyboard closes.
- **Memory, read line by line:** timers and listeners are cleaned up, the soft poster is removed after 1.5 s, and the closed sheet is not mounted. Hardware layers on Today: 0 before and 0 after.
- **Checked on the review emulator (1080x2400) and the Pixel 7a:** every state of Today at the normal font size and at font scale 2.0, the flight of the cards after signing in, and cold starts. Nothing was clipped or overlapping. The only JS error was the crash of D8. This pass was on the build before `final12`. On `final12` most states were opened again, on the emulator.
- **Not measured:** frame times and CPU time of the new Today.
- **State:** Done, commit `acb2417`.

### D8. The app closed when the window got narrower

- **Found by** the pass of D7: `FontSize should be a positive value` (-126, -62 and -96). It happened when the window got narrower while the finished or the unrevealed day was open.
- **Cause:** the small streak line took fixed parts away from the new window width. Those parts come from `scale()`, which keeps the width of the start of the app. So the room, and with it the font size, went below zero.
- **Fix:** `streakLineLayout.ts` puts the number above the week when there is no room beside it. No giant text can be smaller than 1, and posters keep a minimum height. `layouts.test.mjs` checks five layouts at widths of 200 to 2000 and heights of 0 to 2000.
- **Checked on `final12`:** 30 live changes of the size, on both days: no crash.
- **Not tested:** a real split screen, a foldable.
- **Known:** at 240 dp wide, which is not a real phone width, the button covers a part of the words on the poster.
- **State:** Fixed and checked on the emulator, commit `acb2417`.

### D9. Smaller things from the same pass

| What was seen | Cause | State |
|---|---|---|
| The letters of "your first pull" touched | Lines too close | Fixed |
| The letters of the week keys stood too low at font scale 2.0 | React Native 0.88 on Android limits the font size, but not the line height | Fixed |
| Tilted letters had a jagged edge | The text was cut off at its own box | Fixed |
| Signing in with the missed-day account shows an empty soft poster for about half a second before the yellow one | – | Accepted |
| The shadow of the big card darkens the end of "over" | The shadow falls on the word | Accepted |

### D10. The reminder was checked again

- **Pixel 7a:** a reminder planned 2 minutes ahead arrived with the app closed.
- **Emulator, notifications not allowed:** the row in Settings says "Blocked", and its page says "Notifications are off for Pullday." with "Open phone settings". Switching it off and on does not hang, and the state is kept after a restart. When notifications are allowed from outside the app, the message goes away and the alarms are planned. After "Not now" the question does not come back. Nothing is clipped at font scale 2.0.
- **Limits:** `DECISIONS.md`, section 6.
- **State:** Works.

### D11. Swipe: waiting card and fast swiping

- **What was seen,** by hand on a Pixel 7a, at the end: after a swipe the card went to the edge, waited there and then left. And swiping fast (left, right, left, up) did not work.
- **Why no test found it:** scripted swipes are evenly spaced and never rush.
- **Causes:**
  - The waiting was designed. `ResultCard` brought the graded card back at the edge for 900 ms, to show the choice.
  - Every flight took at least 150 ms, so a fast flick was braked when the finger let go.
  - The touch area moved with the flying card, and any new touch stopped that card.
- **Fix:**
  - `ResultCard` is deleted. The choice still shows in the big word and the marks, and now also on the keys (D12).
  - The minimum time is gone: the card leaves at the speed of the finger. The maximum of 350 ms stays, so a slow throw can still be caught.
  - The touch area stays still. A finger on the flying card catches it, and it can still be turned back. A finger anywhere else makes the grade of that card final at once and takes the next card. The old card then leaves at once.
- **Never graded twice:** one function makes a throw final, and it can do that only once for each card. The second guard is unchanged: `saveAnswer` accepts only the next card. So two fast swipes grade two different cards, each once. The same card twice stays the failure.
- **Limits:** a swipe that starts on the flying card catches it. Three cards are drawn ahead, so a fourth very fast swipe can come before React has drawn its card. That touch does nothing, and the swipe must be made again.
- **Checked:** unit tests. `swipe.test.mjs` runs the real swipe code with stand-ins for React and the animations: left, right, left, up without waiting grades four cards, each once and in order. By hand on the Pixel 7a.
- **First run of the swipe probes on `final13`,** on the emulator, which was slow then: a second swipe that started on the flying card caught it in 4 of 4 tries, so one card was graded. Normal swipes: 8 of 8 counted. Short flicks: 3 of 4 counted. The reason for the missed one is not known.
- **On the handed-in build:** a second swipe on the next card graded two different cards in 3 of 3 tries. On the flying card it caught the card in 3 of 3. Short flicks: 3 of 3 counted. Normal swipes: 8 of 8 in each of 3 runs. See "Official run".
- **Older entries:** `ResultCard` in D1, R1 and R8 is the deleted card.
- **State:** Fixed and checked.

### D12. The three keys show the result

- **Why:** since D11 the graded card is gone at once, so it cannot show if the guess was right. The brief asks for it on the card. We chose the word on top, as before, and now also the keys: they tell it at once, so fast swiping never waits.

| | The swiped key | The true key | The other keys |
|---|---|---|---|
| Right | Goes up, with a tick and a yellow star on its corner | The same key | Pale |
| Wrong | Lies flat, with a dashed outline and a cross | Goes up and keeps its arrow | Pale |

- **Not by colour alone:** the tick, the cross, the dashes and the height say it too.
- **An old result cannot show on the next card:** one value on the UI thread shows it only while the pile rests on that card. The word fades with it.
- **Checked:** the unit tests pass, with `keyLook.test.mjs` for the keys.
- **The cost, from a slow session:** this is how the swipe change was checked, `final12` against `final13` in one session. The emulator was slow for both: its own Settings had a p90 of about 31 ms, normally about 17 ms. So these numbers compare only with each other, never with the official table.

| Challenge, 5 runs each | `final12`, before D11 and D12 | `final13`, with both |
|---|---|---|
| Janky frames, median (lowest-highest) | 12.9% (10.8-16.0) | 13.8% (11.9-18.1) |
| Frame time p90, median | 34 ms | 32 ms |
| CPU time of the whole app, median | 2510 ms | 2270 ms |

- **Reading:** the ranges of the janky frames overlap, so no cost was measured. The official numbers are in "Official run".
- **Cold start of `final13`,** when the emulator had its normal speed: first frame mostly 590 to 670 ms, with one start of 1290 ms. First screen 1856 to 1972 ms.
- **Raw files:** `perf/results/ab-final12/ours`, `perf/results/final13b/ours`, and `perf/results/final13/ours` for the cold start and the probes of D11. They are on our PC, not in the repo.
- **State:** Done. The new keys were not looked at again at font scale 2.0.

### Screen sizes

- **Seen on a screen:** the review emulator (1080x2400 at 420 dpi) and the Pixel 7a.
- **Only partly seen:** 360x640 dp and 800x1280 dp. The finished and the unrevealed day were looked at, then that test was stopped.
- **Calculated, not seen:** the rest, by `layouts.test.mjs`.

### The handed-in build

| | |
|---|---|
| File | `pullday-release-final14.apk` |
| Size | 66,642,262 bytes |
| SHA-256 | `bc38538be8d8e6d12a88c0810739200e69359b81a1431434b278f0b87ffee153` |
| Code | Commit `3df371a`. The commits after it change only the performance script and documents |
| Checks | 98 unit tests pass. Lint has 0 warnings. The type check and the Prettier check pass |

It is sent to the reviewers directly, together with the starter APK (`pullday-starter-release.apk`, 53,831,901 bytes). Neither is in the repo.

All numbers in [`RESULTS.md`](RESULTS.md) were measured on this build. The 30-minute memory run below is older: `final12`, built from commit `acb2417`, with 66,635,086 bytes. It has the new Today, but not the new swipe and keys.

### Memory in a long run

**In short:** memory grows while cards are opened and closed. Reanimated keeps the closed pages for a while. In our longest test this had a ceiling. We did not change our code.

**What we saw.** The loop of the long run, for 30 minutes on the emulator with `final12`: 129 rounds, one card opened in each, no crash. Averages of 3 minutes, in MB:

| Minutes | 0-3 | 3-6 | 6-9 | 9-12 | 12-15 | 15-18 | 18-21 | 21-24 | 24-27 | 27-30 |
|---|---|---|---|---|---|---|---|---|---|---|
| All memory (PSS) | 210 | 225 | 228 | 233 | 239 | 245 | 252 | 260 | 264 | 271 |
| Native heap | 98 | 106 | 109 | 114 | 118 | 121 | 127 | 132 | 134 | 139 |
| "Private other" (has the JS memory) | 38 | 43 | 43 | 42 | 45 | 46 | 48 | 50 | 52 | 54 |

- It rises about 2 MB per minute after the first 3 minutes, and does not flatten within 30 minutes.
- The Java heap (14 to 16 MB) and the number of views (383 to 397) do not grow.
- After the loop: 260 MB on the home screen, and 250 MB after Android asked for memory back.

**How we found the cause.** We made test builds of the card page, each with one part taken out. The same card was opened and closed 40 times to warm up, and then 40 times more. This is how much native memory each of those 40 openings left behind:

| Card page | Native memory per opening |
|---|---|
| As it is | 0.53 MB |
| Without the gesture | 0.53 MB |
| Without the calls from the UI thread back to JS (`scheduleOnRN`) | 0.43 MB |
| Without the animated styles | -0.08 MB |
| An empty page | 0.02 MB |
| The starter's card page | 0.07 MB |

**The cause.** Almost all of it comes with the animated styles. Reanimated 4.7.1 gives its UI runtime (the part that runs animations) a handle to each animated view. That handle keeps the native views of a closed page in memory until the UI runtime runs a garbage collection, and it does that rarely. When we forced one there, only as a test, the native memory in use went from 78 to 52 MB. This is an open issue of Reanimated: [#11501](https://github.com/software-mansion/react-native-reanimated/issues/11501). It was reported for Reanimated 4.8.0 with Worklets 0.14.0. We see it with 4.7.1 and 0.13.3.

**Does it stop?** In one run of 320 openings, it did. Native memory in use rose to 112 MB at 160 openings, then fell by itself, and stayed between 72 and 89 MB. All memory (PSS) was 258 MB at its highest and 235 MB at the end. The 30-minute run had only 129 openings, so it ended before that point.

**Other growth we measured, for scale:**

| What | Growth |
|---|---|
| 25 switches between the tabs | 2.3 MB |
| 80 flings deep into the list, 25 MB downloaded | 11 MB |
| The sort sheet opened 40 times | 2.5 MB, native |

**Why we changed nothing.** Forcing a garbage collection would be a workaround. Moving the card's flight away from Reanimated is a risky rewrite the night before the hand-in. We would take the fix of the library when it is there, and measure again.

**Not known:** when the cleanup comes in normal mixed use, and how this looks on a real phone.

## Code review after release testing

### Q1. ESLint

- **What:** `yarn lint`, with Expo's own rules (`eslint.config.js`). A warning also fails it (`--max-warnings 0`). `react-hooks/exhaustive-deps` is an error. `backend/` and `perf/` are not checked by it.
- **Found:** about 15 effects with an incomplete list of dependencies. None was silenced. Each got the pattern that the React docs give for its case:

| Pattern | Example |
|---|---|
| Change the state during the render, not in an effect | `useLandingState.ts`, `useHome.ts` |
| A `key`, so a new user starts with fresh state | `DailyReminder.tsx` |
| `useEffectEvent` for the part that must not start the effect again | `useSwipeCard.ts`, `useMoment.ts` |
| `useCallback` | `useNextPull.ts` |

- **Three places are silenced,** all for `react-hooks/set-state-in-effect`, with the reason next to the code:
  - `CollectionScreen.tsx`: only the render after the tap knows if the server has to answer, so the tap cannot show the empty cards. The cost is one more render, only for a filter that is not on the phone.
  - `useFilm.ts`: the sign-in status comes from outside React and starts the film, and the step must change together with the picture. The cost is one more render, at sign-in and when the server ends the session.
  - `usePasswordEye.ts`, added later: the keyboard type must change just after the password is shown or hidden (D6). The cost is one more render for each press of the eye.
- **Rules that are off:**

| Rule | Why |
|---|---|
| `react-hooks/immutability` | It forbids `sharedValue.value = ...`, which is how Reanimated works. It is a rule for the React Compiler, which we do not use |
| `import/namespace`, `import/no-named-as-default-member` | TypeScript already checks imports, and these two do not understand every package |
| `react/no-unescaped-entities` | It is for HTML |

- **Limit:** the dependency rule does not look at Reanimated's own hooks. Reanimated's Babel plugin finds what they use.
- **State:** Done.

### Q2. Code audit

The source files of the app were read again after release testing. No bug that a user can see was found by reading. (D1 was found on the device, not here.) What was cleaned up:

- A second `Tabs.Screen` in the Binder is gone. It repeated a setting of the tab layout.
- The reveal no longer loads its photo ahead in an effect.
- "Is the phone online" is asked in one place (`useIsOnline`).
- `getTimeZone()` and `formatCount()` are shared, not written again in each file.
- `useSwipeWords.ts` is now `useKeyOpacity.ts`, because that is what it does. `BackToToday.tsx` replaces two copies.
- `useReminder.ts` ignores an answer about the permission that comes too late.

**What a user can notice:**

- The search count has a comma: "1,234 cards".
- When a finished day waits offline, the offline text is there from the first frame.
- A late answer about the reminder permission is ignored.
- Signing out removes an open reminder question at once. This is from the code: it could not be tried on the device.

**Not done then:** showing the hint hand only to first-time users. Changed later: it plays once per phone (D5).

- **State:** Done.

### Q3. Renders, repeated requests and leaks

- **By reading these changes:** no extra re-render without a reason, no request that repeats, and no listener or timer that stays. The extra renders we know are in Q1.
- **On the device:** see the log line of the full device pass.
- **Limit:** this was read, not measured. The memory runs found one thing that reading did not: [Memory in a long run](#memory-in-a-long-run).
- **State:** Done.

### Q4. The final review

Commit `3919659`, found by reading the code. All four are fixed.

| What could happen | Now |
|---|---|
| After the phone's clock was set back, no card in the Binder opened: the guard against a double tap used that clock | The guard uses a clock that cannot go back (`openCard.ts`) |
| An answer of 200 that is not from our server (a Wi-Fi login page, a wrong server URL) crashed Today, and could remove a finished day that was not sent | An answer that is not a JSON object counts as a network error. A waiting day is removed only when the answer has the streak, or when our server refuses the day |
| Sign-in failed when the server did not know the name of the phone's timezone | It signs in once more without it. The server keeps the timezone it had |
| In a very narrow or short window, the filter text and the card could get a size below 1 | They cannot (`compactLayout.ts`, `cardLayout.ts`) |

- **Checked:** unit tests for the JSON check and the sizes. The clock was tried on the emulator (Q5). The timezone name was not tried on a device.
- **After it:** the code was formatted with Prettier (`3df371a`). Layout only. 98 unit tests, lint, the type check and `yarn format:check` pass on that commit.
- **State:** Fixed in code.

### Q5. Last pass by hand on the handed-in build

`pullday-release-final14.apk` on the emulator, 26 Dec 2026, driven with `adb`. No crash and no JS error in the log.

| Checked | Result |
|---|---|
| Keys after a right and a wrong answer, the star on the Rare key at the screen edge | As designed |
| Three very fast swipes | 3 counted. No old star or cross on the next card |
| A key press in place of a swipe | The same result |
| The challenge at font scale 2.0 | Nothing clipped |
| A card in the Binder opens, also with the clock set back one day | Opens |
| Sign-in against a server that answers with a web page | "Something went wrong. Try again." The developer menu still opens and "Back to default" works |
| TalkBack on: Today's button, back arrow, the three keys, the card, the tabs, search, sort, a tile | All have a label. A double tap on a key grades |
| 3 cards sorted, offline, 2 more, kill, reopen offline | Goes on at card 6 |
| All 8 finished offline | Saved. The streak stays 12 until it is sent |
| Back online | Sent by itself. Streak 12 → 13, once |
| Kill in the middle of the reveal's turn | The reveal is offered again. Cards 12 → 13, once |
| 30 seconds in the background in the middle of a challenge | The same card |
| Binder: search, sort, a hard fling that is stopped | Works. Tiles have photos |
| Binder offline, newest first | Saved cards and the offline note |
| Binder offline, after another sort was chosen | **Empty, with the offline note.** Only the newest-first order is saved, but the chosen sort is remembered. Choosing "Newest acquired" brings the cards back. Not changed |
| Reduced motion | The challenge and the reveal work |

- **Not tried:** Today and the Binder against a web-page server, because changing the server signs out. A kill after the card is already face up counts the reveal as seen.

## Rare cases in detail

The short list is in [`DECISIONS.md`](../DECISIONS.md), section 6. Here are the ones that need more words. This part is from reading the code, unless it says otherwise.

- **A half-done challenge at midnight.** The phone keeps the cards of one day. When the challenge stays open, it can be finished on the next day, and it counts for that day. When it is closed, before or after midnight, and opened after midnight, the new day's cards take its place. The half-done one cannot be continued.
- **Clock set back, offline.** It can finish a missed day only if that is the last day the phone downloaded, and it was not played. With direct API calls, every day whose cards were downloaded can be finished late.
- **Clock set forward, offline.** It works only in a challenge that is already open. Sent before the real next day, the server refuses it, and the app sends it again for the day of the cards. Sent later, it counts for the next day. Nothing is gained, because the same cards cannot finish both days. The exact rule: [`API.md`](../backend/API.md#the-day-of-a-finish).
- **Flying.** West: the day never goes back, so there is no second set of cards. East over a date: the streak goes on only if the next finish arrives while it is still the next day in the place the user left.
- **A lost answer.** The server saved the finish, but the phone did not get the answer. It keeps the day and sends it again. If Today loads fresh data before that works, it already shows the day as finished with the won card. The reveal waits, and comes after the day is sent.
- **Signing out.** It deletes this user's files on the phone. A half-done challenge starts again at card 1 with the same cards. A finished day that was not sent is lost, and the dialog says so before. A card that was not revealed gets no reveal, but it is in the Binder.
- **An expired login.** The app signs out on a 401, but only when the refused token is the current one. A wrong password and a late answer for an old token do not end a session. The files stay on the phone. After the same user signs in again, the waiting day is sent and a half-done day of today goes on.
- **One test account on two phones.** The first sign-in of a day rebuilds the account, and removes the note that its cards were downloaded. A phone that was still signed in and already had its cards is then refused (`not_issued`). Today says "That day could not be counted." Today's cards load again and can be sorted again. A finish of an earlier day is lost. Normal accounts are never rebuilt.
- **The reminder on two phones.** A day finished on one phone does not stop the reminder of the other, until the app is opened there.

## Still open after release testing

**Open**

- **Memory rises while cards are opened and closed.** The cause is in Reanimated, and we wait for its fix: see [Memory in a long run](#memory-in-a-long-run).
- **The new Today was not measured on its own.** The new keys were not looked at again at font scale 2.0.
- **No performance numbers from a real phone or any arm64 device,** and none with software rendering. A Pixel 7a was used for other checks only.
- **Not seen on a screen:** most of the app on small phones and tablets, a real split screen, a foldable (D8, "Screen sizes"). The sign-in form with the keyboard open on a small phone, or with another keyboard than Gboard (D6).
- **iOS was not run,** and no screen reader was tried by ear. The iOS font names were read from the files.
- **On the emulator, after airplane mode on mobile data, requests hang until a restart** (D2). Not fixed: it is the emulator's modem, and a real phone (Pixel 7a) does not do it.
- **The test script was only tested on Windows** (P3).

**Accepted**

- **A plain cream moment between the logo and the first screen,** in some starts. The longest was 0.63 s, and 0.73 s when the emulator was slow. The counts are in S1.
- **The status bar icons are light for a moment at the start of the splash,** before and after the fix. In the 28 starts of R7 it was about half of them.
- **The entrance of Today waits for the splash,** so the first screen is complete later (S1).
- **The challenge still costs more than the starter's:** CPU time (2390 against 1590 ms), janky frames (4.09% against 3.68%), p90 and p99.
- **The challenge needs more graphics memory than the starter's.** `meminfo` leaves graphics memory out on this emulator, because the PC's graphics card holds it. `gfxinfo` shows a part of it: 108 MB for ours, 55 MB for the starter's, after the challenge. Ours keeps three large cards ready: two visible, one hidden. So the photo of the next card is there, and two swipes in a row count while JS is busy. We did not measure which part needs how much. Keeping the visible cards as one picture (R1) did not raise this number.
- **The first frame of a cold start is slower than the starter's.** After the build of `6471dbc` the start changed: the fonts are built in and `useFonts` is gone, the login is read before the first render, our code does not hide the splash, and a finished day does not load eight large photos. It did not get faster. Our build before and after, 10 starts each until the first screen is there: 1810 ms (1376-2616) before, 1958 ms (1645-2338) after. First frame, 20 starts each: 625 ms (472-1005) before, 779 ms (600-2039) after. The emulator got slower during this test, so the order was before, after, after, before. The wait of Today's entrance came later and is not in these numbers. In the official run, the first frame came after 586 ms (starter 400 ms), and the first screen after 1678 ms (starter 1258 ms). We did not measure the cause of the later first frame. Likely it is the larger app.
- **A grade key and a swipe at the same instant** can grade nothing. They never grade two.
- **A blurred reveal card on a very slow network** (D3), and the smaller things in D4, D6, D8 and D9.
- **A fourth very fast swipe can be lost,** when React has not drawn its card yet (D11).

**Done**

- **The splash that came back** (S1), **the blurred won card** (I1), **the small page** (D1), **the jumping sign-in form** (D6), **the crash in a narrower window** (D8), **ESLint and the code review** (Q1 to Q4).

## The performance script in detail

How to run it is in [`README.md`](README.md). This part has what is too long for that page.

### The short run and the long run

The default run is short, so that both builds can be measured in about half an hour. The numbers in [`RESULTS.md`](RESULTS.md) are from this default run. `--long` has more repeats:

```
node perf/run.mjs --long --apk <file> --build starter --device emulator-5556 --label my-long-run
node perf/run.mjs --long --apk <file> --build ours --device emulator-5556 --label my-long-run
```

| | Default | `--long` |
|---|---|---|
| Cold starts until the first frame / until the screen is drawn | 6 / 4 | 11 / 6 |
| Measured runs of `fling` and `challenge` | 3 | 5 |
| Warm-up of `fling` | 1 | 1 |
| Warm-up of `challenge` and `reveal` | none | 1 |
| Reveal of each rarity, from the developer menu | not in the run, use `--only reveal` | 3 each |
| Tries of each probe | 3 | 4 |
| 8 swipes of 150 dp in `probes` | no | yes |
| Checks of the device | 4 | after every part |
| Long run | 5 minutes | 5 minutes |

- **Why the fling keeps its warm-up:** the first visit downloads the photos and fills the cache on disk.
- **Why the challenge has none:** in an earlier run with a warm-up, ours needed as much CPU time in the warm-up as in the measured runs. The starter's was slightly above its measured runs. Both builds are treated the same.
- **Why the three reveals are not in the default run:** every challenge of ours ends with the real reveal, with the streak and the waiting card, and that is measured each time. The three took almost 6 minutes.
- **The long run flings up as often as down,** 3 times each, so every round comes back to where it started. An older version flung 3 down and 2 up. Its list went deeper in every round and met new cards, and that alone fills memory. The 30-minute memory run used that older version.

### What is in git

Only the two official runs, one for each build: the text of `gfxinfo`, `framestats`, `meminfo` and the threads for every run, the marks, the control, the cold starts, the long run as CSV, `device.json` and `summary.json`. Of the screenshots, only the three that the report shows. The other screenshots and all trial runs stay on our PC. `TESTING.md` has numbers from those trials, so their raw files are not here. This also counts for the 30-minute memory run (`perf/results/memory-30min-final12/`) and the notes of the tests that found its cause. We can share them.

### Details of the paths

- **Same for both builds:** a fresh install, the same compile state, and a new app process before every run. All movements, pauses and counts are in [`lib/config.mjs`](lib/config.mjs).
- **Compile state `verify`:** this is what a plain `adb install` gives. `speed-profile` needs a usage profile, and a fresh install has no real one.
- **Where the builds differ:** signing in, starting the challenge and resetting the day, and the reveal. These places are marked `ONLY OURS` in the code.
- **The account:** ours signs in as `collector@pullday.test`, with 300 cards like the user of the starter. Nobody else should use it during a run, because the script resets its day.
- **Two fast swipes:** the second starts about 100 ms after the first, once on the flying card and once on the next card. The starter's counter goes up by 2, also when one card was graded twice. Its next card comes 250 ms after a swipe ends. So the script measures the time between the ends of the two swipes: less than 250 ms means the same card twice. Ours saves an answer only for the next card, so its counter counts different cards.
- **Finding buttons:** with `uiautomator dump`, only between measurements. It cannot read a screen that never stands still. Our Today has a flame that keeps moving, so the script finds its button from the place of the tab bar.
- **On a Mac:** keep it awake with `caffeinate -i node perf/run.mjs ...`, use the power cable, and leave the emulator window visible.
- **Which `adb`:** from `ANDROID_HOME` or `ANDROID_SDK_ROOT`, then `PATH`, then the usual SDK folder. The first line of a run says which one.
- **More options:** `--trial "<text>"` marks the report as not final. `--password` gives the password of the test accounts, which is otherwise read from the `README.md` of the repo.

| Exit code of `run.mjs` | Meaning |
|---|---|
| 0 | All chosen paths were measured. The device can still have slowed down: read the last lines |
| 1 | A path stopped, or the script could not start |
| 2 | `--stop-when-slow` found a slow device. Paths may be missing |

### If the device slows down

The short version:

- **Before a run, cold boot the emulator and wait a minute.**
- **A PC that is short of memory slows the emulator,** and then any app looks worse.
- **The script checks Android's own Settings before and after,** and marks the numbers it does not trust.

**What the control is.** At the start, after `fling`, after `probes` and at the end, the script scrolls Android's own Settings and measures the frame times. Settings has nothing to do with our app. When Settings gets slower too, the device got slower and not the app.

**Why it is there.** In our trial the emulator became several times slower after about 45 minutes of heavy use, for every app, until a cold boot. We do not know why. Other work on the computer can do the same.

**When it counts as slow:** its p90 is more than 1.5 times the fastest control under the same `--label`, of both builds. A part is marked when the check before it or after it was slow. With `--long` there is a check after every part. In the official runs it stayed between 17 and 19 ms.

**What you see:**

- The terminal warns at once. The last lines of the run say after which step it was slow, the values, and which results not to use. The same is in `summary.json` under `slowed`.
- The report has a warning at the top. A result is marked "device had slowed, repeat".
- With `--stop-when-slow`, the run stops at the first slow control with exit code 2.

**What to do:**

1. Close other programs. Cold boot the emulator (start it with `-no-snapshot`) and wait 60 seconds.
2. Run again. To repeat only the spoiled paths, use the same `--label` and add `--only`, for example `--only challenge,reveal`. The last line of the run gives you the exact words.
3. Make the report again.

**What it cannot see:** the very first control has nothing to compare with. If the device is slow from the beginning and stays slow, there is no warning. The script does warn when the device has been on for more than 15 minutes. So start with a cold boot, and compare your first control with the later ones.

### The two APKs

If you already have both files, skip this part. You need JDK 17, Node and yarn. If `java` is not found on a Mac, use the one in Android Studio: `export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"`.

**The starter** is the first commit of this repo, `8e0f1db`. It has no lockfile. A plain install picks a newer animation package that does not compile, so name the two versions that Expo recommends. No source file is changed ([`TESTING.md`](TESTING.md), entry B1).

```
mkdir ../pullday-before
git archive 8e0f1db | tar -x -C ../pullday-before
cd ../pullday-before
npm install --save-exact react-native-worklets@0.13.3 react-native-reanimated@4.7.1
npx expo prebuild --platform android --no-install
cd android
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,x86_64
cp app/build/outputs/apk/release/app-release.apk ../../starter.apk
```

**Ours,** from the root of this repo:

```
yarn install --frozen-lockfile
npx expo prebuild --platform android --no-install
cd android
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,x86_64
cp app/build/outputs/apk/release/app-release.apk ../../ours.apk
```

Both files are then in the folder above the repo, so use `--apk ../starter.apk` and `--apk ../ours.apk`.

**Processor types:** both APKs contain `arm64-v8a` (Apple Silicon emulators and phones) and `x86_64` (Intel and AMD). Keep the `-P` part: without it the build has four types, and the APK size cannot be compared with ours.

### The emulator

API 34 Google APIs image, 2 cores, 2 GB RAM, 1080x2400 at 420 dpi. Before a run, cold boot it and wait a minute: see [If the device slows down](#if-the-device-slows-down).

**Android Studio** (labels can differ between versions):

1. Device Manager > **+** > Create Virtual Device > **Pixel 7**.
2. System image: API **34**, Services **Google APIs**. `x86_64` on Intel and AMD, `arm64-v8a` on an Apple Silicon Mac.
3. Additional settings: **CPU cores 2**, **RAM 2 GB**, Graphics **Automatic**, Default boot **Cold**.

**Command line.** `sdkmanager` and `avdmanager` come with "Android SDK Command-line Tools" (Android Studio > SDK Manager > SDK Tools). They need Java: see `JAVA_HOME` in [The two APKs](#the-two-apks). First choose the image for your processor:

| Computer | Line to use |
|---|---|
| Apple Silicon Mac | `IMAGE="system-images;android-34;google_apis;arm64-v8a"` |
| Intel or AMD | `IMAGE="system-images;android-34;google_apis;x86_64"` |

Then, in the same terminal window:

```
sdkmanager "$IMAGE"
echo no | avdmanager create avd -n pullday_review_api34 -k "$IMAGE" -d pixel_7
```

Open `~/.android/avd/pullday_review_api34.avd/config.ini` and set these. Change a line that is already there, and add the ones that are missing:

```ini
hw.cpu.ncore=2
hw.ramSize=2048
hw.lcd.width=1080
hw.lcd.height=2400
hw.lcd.density=420
hw.gpu.enabled=yes
hw.gpu.mode=host
```

Start it as in [`README.md`](README.md#run-it). `-no-snapshot` makes it a cold boot. An emulator made in Android Studio has its own name: `"$ANDROID_HOME/emulator/emulator" -list-avds` shows it.

**Check it:** `adb -s emulator-5556 shell "nproc; wm size; wm density; getprop ro.product.cpu.abi"` must give 2, 1080x2400, 420, and `arm64-v8a` or `x86_64`.

**Compare only the two builds of one run, on one computer.** Even here, the same APK gave different values in two runs: see the end of [`RESULTS.md`](RESULTS.md). On an Apple Silicon Mac the processor, the graphics and the image are different from ours, so your values will differ from the official ones. The difference between the two builds is what counts. We did not measure on a Mac.

### What the numbers mean

| Number | Meaning |
|---|---|
| Janky frames | Frames that missed their deadline, counted by Android (`dumpsys gfxinfo`). |
| Frame time p50, p90, p99 | From the start of a frame until it is finished. p90 = 90% of the frames were faster. All runs together. |
| Frames over 16.7 / 33 ms | Counted from Android's own histogram, which has every frame. It has whole milliseconds, so it counts from 17 and 34. The `framestats` rows give a second count. Those are some milliseconds higher, because Android takes some waiting time off in the histogram. They are in `summary.json`, not in the report. |
| Frames during one finger movement, longest gap | What the eye sees. A frame that was never drawn is in no percentage, but it makes a gap here. |
| CPU time | Processor time of the UI thread, RenderThread and JS thread (`mqt_v_js`) during the path. It is work done, not waiting time. |
| Computer busy | How busy the computer was, "PC busy" in the report. A dash if Node cannot read it. Different values for the two builds make the comparison weaker. Part of it is the emulator itself: a build that does more work also makes the PC busier. |
| `TotalTime` | From the start until the first frame of the app. It does not say that the content is there. |
| Main element is drawn | Until `swipe-progress` (starter) or the button of Today (ours) looks as it will stay. The starter's splash fades for 400 ms, and that is inside its time. Android removes ours with its own fade of about 350 ms, and Today's parts wait 450 ms after the first render, so both are inside our time. The poster behind the button still moves for about 0.2 to 0.6 seconds after the end. Ours starts signed in: it restores the session and draws from saved data, without the network. |
| Total PSS | Memory of the app, with its share of common libraries. |
| Drawing memory | "Total GPU memory usage" of `dumpsys gfxinfo`: what Android's drawing code keeps on the graphics card, most of it as cache. Not in PSS on an emulator. |

### Limits of the test

- **Over 16.7 ms is not the same as dropped.** On the emulator even a smooth frame often takes longer, and Android allows about 33 ms. In the collection, 73% (starter) and 80% (ours) of the frames are over 16.7 ms.
- **RAM is 2,560 MB, not 2,048,** on current emulator versions. They raise it for API 34. The raw `device.json` has the real value.
- **Graphics card or software drawing changes all frame numbers.** Compare builds only with the same setting. It is in `device.json` under `renderer`.
- **Graphics memory is 0 in `dumpsys meminfo` on an emulator.** So graphics memory is missing from the total, and the memory of both builds looks too low. "Drawing memory" shows a part of it.
- **Empty cards are not in any number.** Look at the pictures in `RESULTS.md` (`fling.stop-0s.png` and `fling.stop-1s.png`).
- **"Downloaded" is for the whole phone,** not only this app.
- **Reading the frame list costs a little.** Android keeps only 120 frames, so the script reads them a few times during a path, at the same moments in both builds.
- **No forced garbage collection.** Without root there is no command for it. At the end of the long run the script goes to the home screen and uses `am send-trim-memory ... COMPLETE`, then waits 15 seconds.
- **Five minutes cannot prove that there is no leak.** It can show steady growth.
- **The starter has no reveal,** so there is no "before" for it.
