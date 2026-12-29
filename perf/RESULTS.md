# Performance results

Release builds, before (the starter) and after (ours). Made by `perf/report.mjs` from the raw files. Do not edit by hand. How to run the test: [README.md](README.md).

## In short

- **Better, the collection:** janky frames 10.02% → 2.97%, half the CPU time, and photos are not downloaded again (64 MB → 0 MB a run).
- **Better, the swipes:** a fast second swipe counts (0 of 3 → 3 of 3), and no card is graded twice (4 of 6 → 0 of 6).
- **About equal:** how smooth the challenge is (3.68% → 4.09% janky frames).
- **Worse:** the challenge's CPU time, cold start, memory and APK size. The reasons are in "Where ours is worse, and why".

## Device and builds

- **Device:** emulator, sdk_gphone64_x86_64, API 34, 2 CPU cores, 2,475 MB RAM seen by Android, 1080x2400 at 420 dpi.
- **Starter:** `pullday-starter-release.apk`, 53,831,901 bytes, SHA-256 `34a936548de245e4…`. Measured 2026-12-25 23:53 UTC.
- **Ours:** `pullday-release-final14.apk`, 66,642,262 bytes, SHA-256 `bc38538be8d8e6d1…`. Measured 2026-12-26 00:08 UTC.
- **RAM:** set to 2 GB, but this emulator version raises it to 2,560 MB. **Graphics:** drawn by the PC's graphics card.
- **Speed check:** the p90 of scrolling Android's own Settings, at each check: 19, 17, 18, 17, 17, 17, 17, 17 ms. So the emulator kept its speed. If one check is more than 1.5 times the fastest, the script prints a warning and this document starts with "Problems in this run".

## Before and after

**Bold** = ours is worse. Values are medians of the runs, unless the row says otherwise. Frame times are from all runs together.

| | Starter (before) | Ours (after) |
|---|---|---|
| Collection: janky frames | 10.02% | 2.97% |
| Collection: frame time, normal / slow / slowest | 20 / 32 / 61 ms | **22** / 26 / 32 ms |
| Collection: CPU time | 6,360 ms | 2,990 ms |
| Collection: memory after | 210 MB | 189 MB |
| Collection: downloaded per run | 64 MB | 0 MB |
| Challenge: janky frames | 3.68% | **4.09**% |
| Challenge: frame time, normal / slow / slowest | 16 / 18 / 18 ms | 16 / **21** / **31** ms |
| Challenge: frames drawn, average | 339 | 441 |
| Challenge: CPU time | 1,590 ms | **2,390** ms |
| Challenge: memory after | 142 MB | **184** MB |
| Challenge: drawing memory after (not in the line above) | 55 MB | **108** MB |
| Reveal: janky frames | – | 2.02% |
| Reveal: frame time, normal / slow / slowest | – | 17 / 18 / 26 ms |
| Reveal: CPU time | – | 3,240 ms |
| Reveal: memory after | – | 216 MB |
| Cold start: first frame | 400 ms | **586** ms |
| Cold start: first screen is drawn | 1,258 ms | **1,678** ms |
| Long run: memory in the last minute | 204 MB | **229** MB |
| Long run: downloaded | 1,698 MB | 1 MB |
| A fast second swipe grades the next card | 0 of 3 tries | 3 of 3 tries |
| The same card is graded twice | 4 of 6 tries | 0 of 6 tries |
| A short, fast flick counts | 0 of 3 tries | 3 of 3 tries |
| APK size | 53.8 MB | **66.6** MB |

- **Janky frames:** frames that came too late, counted by Android.
- **Frame time, normal / slow / slowest:** half, 90% and 99% of the frames took this long or less (p50, p90, p99).
- **CPU time:** work done by all threads of the app. **Memory:** Android's total for the app (PSS).
- **Reveal:** the starter has none, so there is no "before".

| Each run | Starter | Ours |
|---|---|---|
| Collection: janky % | 8.26 · 10.02 · 11.5 | 3.23 · 2.96 · 2.97 |
| Challenge: janky % | 3.27 · 3.68 · 3.92 | 4.09 · 4.08 · 4.31 |
| Challenge: frames drawn | 306 · 353 · 357 | 440 · 441 · 441 |
| Challenge: CPU ms | 2010 · 1510 · 1590 | 2460 · 2380 · 2390 |
| Reveal: janky % | – | 2.18 · 2.02 · 1.86 |

## Frame times

![Frame times of both builds, for the collection and the challenge](charts/frame-times.svg)

How long frames take. Our slowest frames are much shorter in the collection, and longer in the challenge.

## The long run

![Memory of both builds over time](charts/memory.svg)

Memory while the script scrolls, opens a card and goes back, again and again.

### What memory does, and why

In the 5-minute run, ours goes from 148 MB to 220 MB in the second minute, while photos and lists load. Then it rises slowly, to 229 MB in the last minute. The starter ends at 204 MB. On the home screen, after Android asked for memory back, ours falls to 201 MB and the starter to 185 MB.

The slow rise comes from the animated parts of the card page: a test build without them hardly grew. We think the animation library, Reanimated, keeps the views of a closed page until a later clean-up. It has an [open issue](https://github.com/software-mansion/react-native-reanimated/issues/11501) about this. Our own two tries to clean up did not clearly lower the total, so nothing is fixed. The numbers are in [DECISIONS.md, section 5](../DECISIONS.md#5-not-done-and-next). Five minutes are too short to rule out a leak, so we also looked at longer runs.

They were made by hand, on older or test builds. Their raw files are not in the repo:

- **30 minutes:** memory rose from 210 to 271 MB and did not level off.
- **320 card openings:** memory peaked at 258 MB, then fell by itself.

## Where ours is worse, and why

- **Challenge, CPU:** ours draws about 440 frames in 10 seconds, the starter about 340. Our keys and the word show the result after every swipe. Each frame also costs about 16% more. Together: 2,390 against 1,590 ms.
- **Challenge, janky frames:** 4.09% against 3.68%. We call this equal, not better. The official runs do not overlap, but on a quiet PC the same build gave 3.6 to 4.3% on the same day, and the starter's runs reach 3.92%. On a busy PC ours went up to 8%. Those extra runs are not in the repo. The slowest frames (p99) are clearly longer.
- **Cold start:** 450 ms of the first-screen time is a wait we chose, so Today moves in after the splash. The first frame is later too. We did not measure why.
- **Memory:** closed card pages stay for a while, as explained above. The challenge also keeps the next cards ready.
- **APK:** 66.6 against 53.8 MB. Both files carry two processor types. For one type the gap is about 7 MB.

## A swipe is saved while JavaScript is blocked

A later fix. Before, a swipe made while JavaScript was blocked was lost when the app was then killed. Now the UI thread saves the answer itself. The tables above were measured before this fix, and before undo.

### What it costs

The swipe screen, before the fix (commit `2a1b427`) and after it. The same script and the same emulator, 29 December 2026.

| 8 swipes in 10 seconds, median of 9 | Before the fix | After the fix |
|---|---|---|
| Janky frames | 1.79% | 1.47% |
| Frame time, normal / slow / slowest, all frames of the 9 runs together | 20 / 24 / 36 ms | 20 / 24 / 34 ms |
| Frames drawn | 613 | 616 |
| CPU time | 3,710 ms | 3,470 ms |
| CPU time, UI thread | 1,360 ms | 1,260 ms |
| CPU time, JavaScript thread | 470 ms | 450 ms |
| Memory after | 179 MB | 180 MB |
| A day with one undo (9 swipes, 8 counted), median of 6: janky frames | 1.84% | 1.69% |
| A day with one undo (9 swipes, 8 counted), median of 6: CPU time | 3,900 ms | 4,095 ms |

| Each run | Before the fix | After the fix |
|---|---|---|
| Janky %, 8 swipes | 1.13 · 0.82 · 1.79 · 1.98 · 2.46 · 2.28 · 2.43 · 1.14 · 0.99 | 1.46 · 1.14 · 0.97 · 1.95 · 2.76 · 1.95 · 1.47 · 1.79 · 0.96 |
| CPU ms, 8 swipes | 3260 · 3220 · 3830 · 3710 · 4020 · 4430 · 4480 · 3490 · 3320 | 3360 · 3300 · 3300 · 3930 · 4830 · 3700 · 3450 · 3840 · 3470 |
| Janky %, with an undo | 1.42 · 1.13 · 2.27 · 2.26 · 1.42 · 2.26 | 1.41 · 1.55 · 1.83 · 1.40 · 1.83 · 2.57 |
| CPU ms, with an undo | 3670 · 3610 · 4130 · 4000 · 3800 · 4730 | 3750 · 4060 · 4130 · 4200 · 4000 · 4700 |

**No cost was seen.** Every difference is smaller than the difference between two runs of the same build. We do not claim that the fix made anything faster.

| The 600 ms after the finger is up | Before the fix | After the fix |
|---|---|---|
| After the 8th swipe: late frames | 19 of 288 | 18 of 300 |
| After the 8th swipe: longest frame, median of 9 | 63 ms | 52 ms |
| After an undo: late frames | 2 of 201 | 2 of 199 |
| After an undo: longest frame, median of 6 | 31 ms | 34 ms |

The 8th swipe has the longest frames in both builds.

**The saving itself,** timed on the UI thread in a test build: 51 swipes, median 0.07 ms, 90% under 0.3 ms, longest 3.1 ms. Three undos: 0.05, 0.06 and 0.48 ms. A frame has 16.7 ms.

- **The runs:** three for each build, in the order before, after, after, before, before, after. Each one with a cold boot. A new install when the build changed (4 of the 6 runs). In each run 3 days of 8 swipes and 2 days with an undo. All swipes counted.
- **Speed check:** 17 to 21 ms in all six runs.
- **Not counted:** three runs of a first try, which had one boot for all runs. The emulator slowed down (speed check 38 ms), so we stopped it and measured again with a cold boot for each run. Their janky medians: 1.1% and 1.6% after the fix, 6.5% before it. So leaving them out does not help the fix. Only the first run of that try, right after the boot, is in the tables.
- **The two builds** have one processor type (x86_64). The handed-in APK has the same JavaScript as the measured one.
- The raw files, the extra script for the undo days and the script that made the medians are not in the repo.

### How it was checked

"Block JS" in the developer menu, a swipe inside the 2 seconds, then the app is killed while JavaScript is still blocked. Release builds, on the emulator. The steps: [TESTING.md](TESTING.md#blocked-and-killed).

| JavaScript blocked, then killed | Before the fix | The handed-in APK |
|---|---|---|
| One swipe | **Lost** 6 of 6 | Kept 7 of 7 |
| Three fast swipes | **Lost** 3 of 3 | Kept 3 of 3 |
| **The 8th swipe** | **Lost** in the one try | Kept 3 of 3: one new card, the reveal comes, nothing left to send |
| **The 8th swipe, offline** | Not tried | Kept in the one try: sent once when online again |
| **Undo,** killed about 0.8 s later. JavaScript not blocked | Not tried in this way | The undo stayed 6 of 6 |

**Known limits**

- A kill during the card's flight still loses that swipe: up to 350 ms, or 150 ms with reduced motion. It is saved when the flight ends.
- Undo does nothing while JavaScript is blocked, because the key needs JavaScript. The swipe stays.
- A kill right after the undo tap (0.02 to 0.35 s) can miss the undo: missed 4 of 11 times with an earlier build of the fix, and 3 of 10 times before the fix (two more tries not counted: the count could not be read after an Android "not responding" dialog).
- "Counted once" was read from the app: one new card, and no finish left to send. The network was not logged.
- Not checked on a real phone, on an arm64 processor or on iOS.

## Raw files

The brief asks for the raw output of every run. For the tables of the two official runs it is in the repo, one folder for each build: [`results/official-starter/starter/`](results/official-starter/starter/) and [`results/official-ours/ours/`](results/official-ours/ours/).

In the file names, `fling` means the collection test and `finish` means the reveal.

| File | What it is |
|---|---|
| `summary.json`, `device.json` | All numbers; the device and the build |
| `*.gfxinfo.txt`, `*.framestats.csv` | Android's frame counts; the single frames |
| `*.meminfo.txt`, `*.threads.txt` | Memory; CPU time of each thread |
| `*.marks.txt` | When each finger movement started and ended |
| `coldstart.*.txt` | Every cold start |
| `sustained.memory.csv` | Memory over the long run |
| `probes.json`, `control.*.txt` | The swipe checks; the speed checks |
| `logcat.txt` | Crashes and errors: none |
| `fling.stop-*.png` | The screen after a stopped fling: [starter](results/official-starter/starter/fling.stop-0s.png) (no photos yet), [ours](results/official-ours/ours/fling.stop-0s.png) |
