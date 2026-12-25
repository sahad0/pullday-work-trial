# Test log: what we found and what we changed

This file was written during release testing. Each entry says what was tested, what was found, what was changed, and how it was checked. The final numbers are in [`RESULTS.md`](RESULTS.md); this file is the story behind them.

Many numbers here are from separate, smaller tests: the crash counts, the splash recordings, the sets of 12 cold starts, and the before and after of single fixes. Their raw files are not in the repo. Only the raw files of the official run are.

States: **Fixed and checked**, **Fixed, check open**, **Open**, **Accepted**.

In P1 and in the fix list (R1 to R11), "final build" means the build of commit `6471dbc`. The app changed after that: see S1, I1, D1 and "Code review after release testing". The last build is named in "Full device pass on the release build".

## The test setup

| | |
|---|---|
| Emulator | API 34, Google APIs image (`system-images;android-34;google_apis;x86_64`, revision 14) |
| CPU cores | 2 |
| Screen | 1080x2400 at 420 dpi |
| RAM | Set to 2,048 MB. The emulator raises it to 2,560 MB (see finding E1). |
| Graphics | The PC's graphics card (`host`). Not measured with software rendering. |
| Builds | Release builds only: the starter (first commit) and ours. Both contain `x86_64` and `arm64-v8a`. |
| Real phone | Not done yet. |

How to create the same emulator: see [`README.md`](README.md) in this folder.

## Findings

### E1. The emulator gives 2,560 MB of RAM, not 2,048

- **Found:** the device reported 2.42 GB after boot, with "2048" in its settings. The emulator log says `Increasing RAM size to 2560MB`.
- **Cause:** current emulator versions enforce a minimum RAM per Android version. For API 34 it is 2,560 MB. Starting with `-memory 2048` gives the same 2,560 MB (tested).
- **What we did:** nothing to the emulator. We measure at 2,560 MB and say so. An older emulator version may give a real 2,048 MB.
- **State:** Accepted.

### A1. A swipe right after a card flies out was lost

- **Found by:** reading every animation and gesture for work that waits for the JS thread, before the release tests. This matches the old testers' complaint "half my swipes don't register".
- **Cause:** one invisible touch area catches the finger, and it moves with the top card. When a card flew out, the touch area went off the screen with it. It came back only when the JS thread had run and React had drawn again. A finger put down before that touched nothing. On a fast phone the gap is a few milliseconds. On a slow phone it is longer, after every card. With the developer menu's "Block JS" it is up to 2 seconds.
- **Fix:** when a card lands off the screen, the UI thread itself points the touch area at the next card and moves it back to the middle. It no longer waits for JS. JS is still told about each grade, once and in order.
- **Checked on the development build:** two swipes inside one 2-second JS block both flew and the counter went up by exactly 2 afterwards; catching a flying card graded nothing; three fast presses on a grade button graded one card; a full challenge of 8 reached the reveal with one card won; after a kill at card 3 it resumed at card 4; with reduced motion all 8 were graded and none came back.
- **Found in review of the fix:** a grade button pressed while JS was busy, followed by a swipe of the same card, would have graded the next card when JS woke up. A press now carries the card it was pressed for and is dropped if the pile has moved on.
- **Known limits, accepted:** a second swipe that starts less than about 150 ms after the first is not counted, because the first card is still flying (183 ms and more: both count). While JS is blocked, at most three cards can be swiped, because three are drawn. If the app is killed during a JS block, the swipes made in that block are not saved yet.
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
- **What stays:** the fault in Android and Hermes is still there. With the checker off, nothing walks that stack, so it cannot crash the app this way. The price: this app no longer gets GWP-ASan reports about real memory errors. Real arm64 phones were not tested. Remove the plugin when the upstream issue is fixed.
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

- **Counted again later:** 0 of 40 in the full device pass (four sets of 10 starts), and 0 of 10 on the last build.
- **No white frame** in any start of the table. Signed out, the flicker was not seen before the fix either, so those rows prove no gain.
- **The price, a plain cream moment:** Android fades the logo out first and then shows the app. In some starts the screen is plain cream in between. Only this fix: 11 of 40 signed in (longest 300 ms), 14 of 20 signed out (352 ms). Before: 2 of 30 (490 ms) and 0 of 15. All changes, signed in: 2 of the first 19 starts (403 ms), and 8 of the later 21, on a slowed emulator (728 ms). Signed out: 1 of 20 (425 ms). With the entrance below: 1 of 32 signed in (165 ms), 2 of 10 signed out (631 ms). Known, accepted by the owner.
- **The entrance of Today played below the splash:** on an unfinished day it was already over when the splash was gone. Android's fade takes a fixed 349 ms, and the app gets no signal at its end without the listener. So on Android 12 and newer the entrances wait until 450 ms after the first render (`src/utils/splashLeft.ts`). Anything shown later does not wait.
- **The price of the wait:** the first screen is complete later. On an unplayed day, each build after its own cold boot, it was there after 1373 ms (1081-1586) on the build of `6471dbc` and after 1720 ms (1523-2090) on the last build: about 350 ms later. First frame: 568 and 699 ms. The last build has the other changes of the start too, so the wait may not be all of it. In the official run the last build needed 1883 ms, on a finished day.
- **Its limit:** the 450 ms are Android's 349 ms and about 100 ms from the first render to the first frame. The 100 ms are an estimate. On a slow phone the entrance can still start under the fade.

| Build with the entrance wait | Starts | First moving part, after the logo is gone |
|---|---|---|
| Finished day | 22 | 100 to 200 ms, median about 140 ms |
| Missed day, not finished | 10 | 133 to 449 ms, median 334 ms |

- In none of the 32 starts did anything move while the logo was visible. The missed day waits longer than needed in half of the starts. The reason is not known. Coming back to Today and the arrival after signing in looked the same as before, one recording each.
- **State:** Fixed on the emulator. Not tested: a real phone, arm64, Android 13 and older, iOS.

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

Checked with scripts that send touches to the same build (`adb`), not by hand:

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

- **Not checked:** a real phone, iOS, graphics memory (`meminfo` reports 0 on the emulator), dragging the reveal card, the introduction, and a screen reader.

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

This table is from reading the code. On the release build, P1 checked one part of it: two swipes while JS is blocked both fly and both count once. The other lines were not checked there.

## Open questions, and what the numbers answered

- **The flame on Today** updates the screen on every frame for as long as Today is open. Still open: Today was not measured on its own, and the flame was not changed.
- **Moving card shadows** are blurred shadows that move or scale. Answered for the swipe deck and the result card: they did cost a lot, and are now drawn once (R1, P1). Still open for the introduction and the waiting reveal card.
- **The holo reveal** covers the whole screen. Answered for the emulator: median 1.7% janky frames, and it needs the most CPU time of the three previews (`RESULTS.md`).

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

25 December 2026, evening. The starter and our last build (`pullday-release-final4.apk`), one after the other on the same emulator, with a cold boot before each. This is the only run that is compared in `RESULTS.md`, and its raw files are in the repo.

It replaces an earlier official run from that morning, on the build of commit `6471dbc`.

The build that is handed in, `pullday-release-final6.apk`, came after this run. It differs by two small changes (entry D5), and neither is in a measured part.

| | Starter | Ours |
|---|---|---|
| Collection: janky frames | 11.52% (9.78-13.47) | 3.2% (3.19-3.47) |
| Collection: frame time p50 / p90 / p99 | 22 / 34 / 65 ms | 25 / 28 / 32 ms |
| Collection: CPU time, whole app | 6210 ms (5670-6350) | 3510 ms (3460-3550) |
| Challenge: janky frames | 3.61% (3.48-3.82) | 4.51% (4.21-4.98) |
| Challenge: frame time p50 / p90 / p99 | 15 / 18 / 18 ms | 16 / 24 / 34 ms |
| Challenge: CPU time, whole app | 1650 ms (1510-1810) | 2920 ms (2910-2930) |
| Fast second swipe grades one card | 0 of 4 tries | 4 of 4 tries |
| Short fast flick counts | 0 of 4 tries | 4 of 4 tries |
| Cold start: first frame | 387 ms (332-521) | 636 ms (540-828) |
| Cold start: first screen is drawn | 1356 ms (1019-1528) | 1883 ms (1730-1923) |
| 5 minutes: memory in the last minute | 221 MB | 217 MB |
| 5 minutes: downloaded | 1,772 MB | 15 MB |

- **Compare the two columns, not two runs.** The same APK of ours (`6471dbc`) needed 920 ms of UI thread time for the challenge in the morning and 1050 ms in the evening. That is more than the difference between our builds: three of them, measured one after the other that evening, needed 1050, 1070 and 1090 ms.
- **Control:** Android's own Settings had a p90 of 17 to 21 ms in the starter's run and 18 to 20 ms in ours. So the emulator kept its speed.
- **Log:** no crash and no JS error in either run.
- **More:** all paths, the memory chart, and where ours is worse: [`RESULTS.md`](RESULTS.md).

## Full device pass on the release build

The whole app was tried again on the emulator described above (API 34, 2 cores, RAM set to 2 GB). **This full pass was on `pullday-release-final2.apk`.** It led to the fix of D1, the page size. That fix is the only code difference to the last build:

| Last build | |
|---|---|
| File | `pullday-release-final4.apk` |
| Size | 66,616,218 bytes |
| SHA-256 | `86fdc949725b94fca602f1e8128f11dd15cb35dc5aac2e32afb9ea82112b1bcd` |

**Repeated on the last build:**

| Part | Result |
|---|---|
| 30 cold starts into the challenge | 0 small pages (D1) |
| 10 signed-out starts | 0 small pages (D1) |
| A full challenge, 4 swipes and 4 keys, then the reveal | Passed |
| The Binder | Passed |
| 10 starts for the splash | It came back in 0 (S1) |
| Screenshots of every screen, before and after the fix | Look the same |
| The whole official performance run | No crash and no JS error in the log |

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
| After, on the last build | 0 of 30 | 0 of 10 |

- **Also checked:** screenshots of the other screens look the same as in a start that was right before the fix.
- **State:** Fixed on the emulator. Not checked: other screen sizes, other Android versions, a real phone.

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
- **Why not now:** it is native code, and we could not test it on a real phone before the hand-in.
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
- **Checked on a Pixel 7a (Android 17, arm64), on the build before these two changes:** install, sign-in, Today, the Binder, and airplane mode (D2).
- **Not checked:** that the row is hidden for an account outside `@pullday.test` (no such account exists), iOS.

| Build that is handed in | |
|---|---|
| File | `pullday-release-final6.apk` |
| Size | 66,616,706 bytes |
| SHA-256 | `5dff95ea9b56cf1f040283e15facd3df6d60a4bc1bddee8409f6abd80c87471d` |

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

- **Two places are silenced,** both for `react-hooks/set-state-in-effect`, with the reason next to the code:
  - `CollectionScreen.tsx`: only the render after the tap knows if the server has to answer, so the tap cannot show the empty cards. The cost is one more render, only for a filter that is not on the phone.
  - `useFilm.ts`: the sign-in status comes from outside React and starts the film, and the step must change together with the picture. The cost is one more render, at sign-in and when the server ends the session.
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

**Not done:** showing the hint hand only to first-time users.

- **State:** Done.

### Q3. Renders, repeated requests and leaks

- **By reading these changes:** no extra re-render without a reason, no request that repeats, and no listener or timer that stays. The two extra renders we know are in Q1.
- **On the device:** see the log line of the full device pass.
- **Limit:** this was read, not measured. A slow memory leak is still not ruled out (see below).
- **State:** Done.

## Still open after release testing

**Open**

- **On the emulator, after airplane mode on mobile data, requests hang until a restart** (D2). Not fixed: it is the emulator's modem, and a real phone (Pixel 7a) does not do it.
- **Not measured:** a real phone, any arm64 device, and software rendering. The iOS font names were read from the files, but not run on iOS.
- **Five minutes do not prove that there is no slow memory leak.**
- **The test script was only tested on Windows** (P3).

**Accepted**

- **A plain cream moment between the logo and the first screen,** in some starts. The longest was 0.63 s, and 0.73 s when the emulator was slow. The counts are in S1.
- **The status bar icons are light for a moment at the start of the splash,** before and after the fix. In the 28 starts of R7 it was about half of them.
- **The entrance of Today waits for the splash,** so the first screen is complete later (S1).
- **The challenge still costs more than the starter's:** CPU time (2920 against 1650 ms), janky frames, p90 and p99.
- **The challenge needs more graphics memory than the starter's.** `meminfo` leaves graphics memory out on this emulator, because the PC's graphics card holds it. `gfxinfo` shows a part of it: 102 MB for ours, 45 MB for the starter's, after the challenge. Ours keeps three large cards ready: two visible, one hidden. So the photo of the next card is there, and two swipes in a row count while JS is busy. We did not measure which part needs how much. Keeping the visible cards as one picture (R1) did not raise this number.
- **The first frame of a cold start is slower than the starter's.** After the first official run (`6471dbc`) the start changed: the fonts are built in and `useFonts` is gone, the login is read before the first render, our code does not hide the splash, and a finished day does not load eight large photos. It did not get faster. Our build before and after, 10 starts each until the first screen is there: 1810 ms (1376-2616) before, 1958 ms (1645-2338) after. First frame, 20 starts each: 625 ms (472-1005) before, 779 ms (600-2039) after. The emulator got slower during this test, so the order was before, after, after, before. The wait of Today's entrance came later and is not in these numbers. In the official run on the last build, the first frame came after 636 ms (starter 387 ms), and the first screen after 1883 ms (starter 1356 ms). We did not measure the cause of the later first frame. Likely it is the larger app.
- **A grade key and a swipe at the same instant** can grade nothing. They never grade two.
- **A blurred reveal card on a very slow network** (D3), and the smaller things in D4.

**Done**

- **The splash that came back** (S1), **the blurred won card** (I1), **the small page** (D1), **ESLint and the code review** (Q1 to Q3).
