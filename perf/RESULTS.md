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

The slow rise comes mostly from Reanimated, the animation library. It keeps the views of a closed card page until its own clean-up runs, and that is rare. This is an [open issue](https://github.com/software-mansion/react-native-reanimated/issues/11501) of the library. Five minutes are too short to rule out a leak, so we also looked at longer runs.

They were made by hand, on older or test builds. Their raw files are not in the repo:

- **30 minutes:** memory rose from 210 to 271 MB and did not level off.
- **320 card openings:** memory peaked at 258 MB, then fell by itself.

## Where ours is worse, and why

- **Challenge, CPU:** ours draws about 440 frames in 10 seconds, the starter about 340. Our keys and the word show the result after every swipe. Each frame also costs about 16% more. Together: 2,390 against 1,590 ms.
- **Challenge, janky frames:** 4.09% against 3.68%. We call this equal, not better. The official runs do not overlap, but on a quiet PC the same build gave 3.6 to 4.3% on the same day, and the starter's runs reach 3.92%. On a busy PC ours went up to 8%. Those extra runs are not in the repo. The slowest frames (p99) are clearly longer.
- **Cold start:** 450 ms of the first-screen time is a wait we chose, so Today moves in after the splash. The first frame is later too. We did not measure why.
- **Memory:** closed card pages stay for a while, as explained above. The challenge also keeps the next cards ready.
- **APK:** 66.6 against 53.8 MB. Both files carry two processor types. For one type the gap is about 7 MB.

## Raw files

The brief asks for the raw output of every run. It is in the repo, one folder for each build: [`results/official-starter/starter/`](results/official-starter/starter/) and [`results/official-ours/ours/`](results/official-ours/ours/).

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
