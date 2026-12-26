# Performance of the swipe screen, with undo

Undo touches one screen: the daily challenge. So only that screen was measured again, with the same script and on the same emulator as the main report ([perf/RESULTS.md](../../perf/RESULTS.md)).

## In short

- **Not worse:** janky frames (4.09% → 1.1%) and memory.
- **Worse:** CPU time, 2,390 → about 3,400 ms. The time line under the Undo key draws for 3 seconds after each swipe, so more frames are drawn.
- All 8 swipes counted in every run.

## The numbers

Each column is one run of the script: 8 swipes in 10 seconds, 3 times. Values are the medians of the 3.

| Challenge | Before undo | With undo, run 1 | With undo, run 2 |
| --- | --- | --- | --- |
| Janky frames | 4.09% | 1.14% | 1.13% |
| Frame time, normal / slow / slowest | 16 / 21 / 31 ms | 21 / 24 / 32 ms | 20 / 23 / 32 ms |
| Frames drawn | 441 | 615 | 618 |
| CPU time | 2,390 ms | 3,340 ms | 3,400 ms |
| CPU time, JavaScript thread | 380 ms | 420 ms | 410 ms |
| Memory after | 184 MB | 182 MB | 179 MB |
| Swipes counted | 8 of 8 | 8 of 8 | 8 of 8 |

- **Before undo:** `pullday-release-final14.apk`, measured 2026-12-26 00:08 UTC. This is the "ours" of the main report.
- **With undo:** `pullday-release-undo.apk`, 66,655,214 bytes, SHA-256 `9df892697dacca07…`. Measured 2026-12-26 19:32 and 19:44 UTC. Run 2 was on a freshly started emulator.
- **Device:** emulator, API 34, 2 CPU cores, 2 GB RAM, 1080x2400 at 420 dpi.
- **Speed check:** scrolling Android's own Settings took 17 to 18 ms (p90) in both runs, as in the main report. So the emulator kept its speed.

## What it means

- **CPU:** about 1 second more in 10 seconds of swiping. The line moves on the UI thread, so the extra time is in the UI and render threads. The JavaScript thread hardly changes (380 → about 415 ms).
- **Frames:** about 40% more frames are drawn, because the line keeps moving between swipes. The normal frame takes 20 ms, before 16 ms.
- **Janky frames:** lower with undo. We do not claim undo made it better: the two builds were measured on different days.
- **The decision:** the cost is accepted. The user sees how long undo is still possible. It is written in [DECISIONS.md, section 2](../../DECISIONS.md#2-the-decisions-that-matter).

## What was not measured

- Cold start, the collection, the reveal and the long run were not measured again in a clean run. Undo does not touch those screens.
- One full run of the script with undo was made on a busy PC (45 to 49% busy; the other runs 11 to 20%). It gave 2.76% janky frames and 4,690 ms CPU time for the challenge. It is not counted, because the script asks for a quiet PC. Its files are not in the repo.
- Nothing was measured on a real phone.

## Raw files

The output of both runs: [`raw/swipe-run-1/`](raw/swipe-run-1/) and [`raw/swipe-run-2/`](raw/swipe-run-2/). The file names are explained in [perf/RESULTS.md](../../perf/RESULTS.md#raw-files).

To run it again:

```
node perf/run.mjs --apk <folder>/pullday-release-undo.apk --build ours --device emulator-5556 --label my-run --only challenge
```
