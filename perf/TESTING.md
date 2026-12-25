# Test log: what we found and what we changed

This file was written during release testing. Each entry says what was tested, what was found, what was changed, and how it was checked. The final numbers are in [`RESULTS.md`](RESULTS.md); this file is the story behind them.

Many numbers here are from separate, smaller tests: the crash counts, the splash recordings, the sets of 12 cold starts, and the before and after of single fixes. Their raw files are not in the repo. Only the raw files of the official run are.

States: **Fixed and checked**, **Fixed, check open**, **Open**, **Accepted**.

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
- **State:** Fixed and checked on the development build (`c82ce68`). Release build check is open.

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
- **Checked:** 28 more recorded starts, 14 and 14: no near-white frame. The same empty moment happened once, signed out, and it was cream. These recordings were made on a build that also had the R7 setting. The final build does not have that setting, and it also has `duration: 0` (below). For the cold start time, see P1.
- **A second flicker, found later:** in some starts the first screen (mostly Today) is there for one or two recorded frames, sometimes up to four. Then the full splash comes back, and only then it goes away. This is probably what was first seen by hand.
- **Likely cause, not proven:** `expo-splash-screen` always sets an exit listener. Android 12 and newer then hands a copy of the splash to the app, and the first screen can be seen before that copy is there.
- **An overlap, on every start:** the logo faded for 400 ms on top of the first screen while Today's cards were already moving in.
- **What we tried:** every recording was checked frame by frame. This is a second, separate set of recordings, also for the "before" build: 15 starts, not the 28 above.

| Build | Splash came back, signed in | Splash came back, signed out |
|---|---|---|
| 400 ms fade (the default, before) | 3 of 10 | 0 of 5 |
| 150 ms fade | 5 of 10 | 0 of 5 |
| No fade, `duration: 0` (chosen) | 0 of 10, then 4 of 20 on the final build: 4 of 30 | 1 of 10 |
| Hide after the first layout and one more frame, 150 ms fade | 5 of 10 | not recorded |
| Hide after the first layout and one more frame, no fade | 2 of 10 | not recorded |
| Test only: Today without its entrance animations, 150 ms fade | 2 of 10 | not recorded |
| Test only: Android removes the splash itself | 0 of 10 | not recorded |

- **Chosen:** `SplashScreen.setOptions({ duration: 0 })`. The logo no longer lies on top of moving cards. When the splash does come back, it is there for one recorded frame and does not fade after that. The price: the logo is cut off instead of fading, and in some starts the plain cream screen is empty for about 0.2 to 0.3 seconds before the first screen comes.
- **Not a proven fix for the splash that comes back:** the count looks lower than with a fade, but the builds ran on different boots and the numbers are small. The first 10 starts showed 0, the next 20 showed 4.
- **Not chosen:** one native line in `MainActivity` that clears the exit listener, so Android removes the splash itself. It would need a second plugin of our own that works around a library, and the status bar icons were almost invisible for about 0.3 to 0.5 seconds. Its 0 of 10 is also too few starts to call it a fix.
- **State:** The white frame and the overlap are fixed, commit `80c3122`. The splash that comes back is **still open**.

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
| R4 | The three fonts are loaded by JS after the first render, and the app shows nothing until then. | Code | Put the three font files in the app with the `expo-font` config plugin, for Android. Expo recommends this. `useFonts` stays: it finds them at once on Android, and still loads them on iOS, where the font names are different. | Low. Needs a new native build. The app gets up to 0.5 MB larger. | `--only coldstart`: "Main element of the first screen is drawn". Not `TotalTime`, see R10. The text must look the same. | Removed: no gain | 12 starts each, taken in turn, until the content is there: 1741 ms (1378-2388) before, 1760 ms (1500-2160) after. |
| R5 | The saved login is read only after the first render. | Code | Start `loadSavedSession()` when the root layout file loads, next to `preventAutoHideAsync()`. It then runs while React starts. | Low. The app still waits for the answer, so the wrong screen is never shown. | `--only coldstart`: the same row as R4. Start signed in, signed out, and with an unfinished introduction. | Removed: no gain | Together with R4, in the same test: 1769 ms (1521-2046). |
| R6 | The splash is cream, but the window behind the app has the near-white colour of the Android theme. It can be seen for a moment if the splash starts to fade before the first screen is drawn. | Code. The flash itself is not proven. | Set `backgroundColor` to `#FCF5EA` in `app.json`. `expo-system-ui` is already installed and uses it for the window. | Very low. Needs a new native build. | Record the screen during 10 cold starts and look at each frame while the splash fades. | Done, `80c3122` | The flash is real: 2 of 28 starts before, 0 of 28 after. The cause is in S1, and it is not the start of the fade. |
| R7 | The theme does not ask for dark status bar icons. JS does it when the first screen is there, so the icons can change from light to dark at that moment. | Code. Not seen on a device. | Add the `expo-status-bar` config plugin with `style: "dark"`. | Very low. Needs a new native build. | The same recording as R6. | Dropped | In 28 recorded starts the icons never changed when the first screen came. They change at the start of the splash, up to about half a second after it fills the screen. With the plugin, light icons were still seen in 12 of 28 starts (before: 15 of 28), so it does not solve that. |
| R8 | A hidden copy of the top card waits to be the result card. The idea was to add it 350 ms later. | Code | None. It would move the work, not remove it. A fixed wait can also hit the next swipe, and the photo could then appear late. | | | Dropped: a timer is not a real fix, and no measurement shows that this copy costs frames. | |
| R9 | Reanimated has a setting (`ANDROID_SYNCHRONOUSLY_UPDATE_UI_PROPS`) that moves views without React Native's normal update. It could lower the UI thread time. | Code and the Reanimated docs | None. The docs warn that a `Pressable` inside a moving view can lose its press. We have these: the reveal card and its two buttons, the sign-in form and its button, the "today's card" corner, and Today's button right after signing in. | | | Known cost: it changes touch in the whole app, and the reveal card moves all the time while it waits for a tap. | |
| R10 | Two notes in the report are wrong or missing. Today's button has no entrance animation on a signed-in start. At that time the splash faded for 400 ms in both builds, and "Main element is drawn" includes that fade. In the trial, `TotalTime` ended long before our first screen was there, so it does not show our start work. | Trial raw files and code | Correct the text in `README.md` and `report.mjs`. | None. | Read the new report. | Done | Our splash does not fade any more (see S1), but the starter's still does. The new text says so, because it helps our time for "Main element is drawn". |
| R11 | Other work at the start: the reminder is planned again, `/me` is asked when it is older than a minute, and today's photos are checked. | Code | None. It starts after the first render, does not hold back the splash, and is needed. Calls for the same data share one request. | | | Dropped: no measured cost. | |

## Official run

25 December 2026. The starter and our final build (`6471dbc`), one after the other on the same emulator, with a cold boot before each. This is the only run that is compared in `RESULTS.md`, and its raw files are in the repo.

| | Starter | Ours |
|---|---|---|
| Collection: janky frames | 14.73% (9.11-18.1) | 3.23% (2.96-3.78) |
| Collection: frame time p90 / p99 | 36 / 105 ms | 27 / 32 ms |
| Challenge: janky frames | 3.95% (3.67-4.29) | 4.19% (4-5.01) |
| Challenge: frame time p90 / p99 | 17 / 20 ms | 21 / 31 ms |
| Challenge: CPU time, whole app | 1770 ms (1760-1890) | 2550 ms (2520-2760) |
| Fast second swipe grades one card | 0 of 4 tries | 4 of 4 tries |
| Short fast flick counts | 0 of 4 tries | 4 of 4 tries |
| Cold start: first frame | 373 ms (308-529) | 531 ms (506-637) |
| Cold start: first screen is drawn | 1247 ms (1059-1393) | 1118 ms (1013-1517) |
| 5 minutes: memory in the last minute | 219 MB | 219 MB |
| 5 minutes: downloaded | 1,700 MB | 15 MB |

- **Control:** Android's own Settings had a p90 of 17 to 20 ms in the starter's run and 17 to 21 ms in ours. So the emulator kept its speed.
- **Crashes:** none in either run.
- **More:** all paths, the memory chart, and where ours is worse: [`RESULTS.md`](RESULTS.md).

## Still open after release testing

- **The splash comes back for one recorded frame** in some starts: 4 of 30 signed in, 1 of 10 signed out. The counts for each variant are in S1. A native fix exists, but we did not take it.
- **The challenge still costs more than the starter's:** CPU time, p90 and p99.
- **The first frame of a cold start is slower than the starter's.**
- **Not measured:** a real phone, any arm64 device, and software rendering. The introduction was not checked on the release build (A2).
- **Graphics memory is 0 in `meminfo` on this emulator.** Android's drawing code reports a part of it, and there our challenge needs 107 MB against 55 MB.
- **Five minutes do not prove that there is no slow memory leak.**
- **The test script was only tested on Windows.**
- **A grade key and a swipe at the same instant** can grade nothing. They never grade two.
