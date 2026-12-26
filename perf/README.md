# Performance test

One script drives a release build on an Android emulator and measures it. A second one puts both builds next to each other.

- **Our numbers:** [`RESULTS.md`](RESULTS.md)
- **Details** (making the APKs and the emulator, what each number means, limits) **and our test log:** [`TESTING.md`](TESTING.md#the-performance-script-in-detail)

## What you need

- Node 22 or newer, and the Android SDK. Set `ANDROID_HOME` to it. No `npm install` is needed for the script.
- An emulator with API 34, 2 cores, 2 GB RAM and 1080x2400. [How to make it](TESTING.md#the-emulator).
- The two release APKs: the starter and ours. [How to build them](TESTING.md#the-two-apks).
- Internet: our build signs in with a test account, and both builds load photos.

## Run it

Start the emulator with a cold boot, and wait one minute after it is ready:

```
"$ANDROID_HOME/emulator/emulator" -avd pullday_review_api34 -port 5556 -no-snapshot
```

Measure the starter. Then close the emulator, cold boot it again, and measure ours:

```
node perf/run.mjs --apk ../starter.apk --build starter --device emulator-5556 --label my-run
node perf/run.mjs --apk ../ours.apk --build ours --device emulator-5556 --label my-run
```

Make the report:

```
node perf/report.mjs --label my-run
```

**Time:** 13 minutes for the starter and 15 for ours, on our PC. 5 of them are the long run. The script prints the total at the end. The numbers in `RESULTS.md` are from exactly this run. Ours takes longer because it signs in, starts a new day before each challenge, and has a reveal.

Do not touch the emulator during a run, and close other heavy programs.

## What it measures

The same path for both builds. Every run starts in a new process.

| Part | What happens | How often |
|---|---|---|
| `coldstart` | Time until the first frame. Then time until the first screen is drawn, read from screenshots | 6 and 4 starts, the first of each is dropped |
| `fling` | 11 hard flings in the collection, and 3 times a finger that stops the list | 3 runs, after 1 warm-up |
| `challenge` | 8 swipes. In ours also the streak and the real reveal. The starter has no reveal | 3 runs |
| `probes` | Do fast swipes and short flicks count? | 3 tries of each |
| `sustained` | 5 minutes: fling down, open a card, back, fling up, Today, collection. Memory every 10 seconds | 1 run |

The frame, CPU and memory numbers are taken in `fling` and `challenge`. The reveal is measured apart from the swipes. The three rarities one by one are not in the normal run, because every challenge of ours ends with a real reveal. For them use `--only reveal`.

Each round of `sustained` flings up as often as down, so it comes back to where it started. The device is checked 4 times during a run.

## What you get

In `perf/results/my-run/`:

| File | What |
|---|---|
| `RESULTS.md`, `*.svg` | The report and its charts |
| `starter/`, `ours/` | The raw output of Android for every run, `sustained.memory.csv`, screenshots |
| `device.json`, `summary.json` in each | The device and the build, and all numbers |

## Options

| Option | Meaning |
|---|---|
| `--only fling,challenge` | Only these parts. The other results of the same label stay |
| `--only reveal` | Ours: the reveal of a common, a rare and a holo card, from the developer menu |
| `--repeats 5` | Measured runs of `fling` and `challenge` |
| `--minutes 10` | Length of the long run |
| `--label my-run` | Folder of the results. Always use your own: without it, the report script writes our official `RESULTS.md` again |
| `--long` | More repeats, and the three reveals. About 30 minutes for ours |
| `--stop-when-slow` | Stop as soon as the emulator has slowed down |
| `--help` | All options |

## What could be improved in the script

- **The emulator gets slower over time.** The script scrolls Android's own Settings at the start, twice between the parts, and at the end. When that is 1.5 times slower than at its best, the report marks the parts next to it. It cannot repair them: cold boot, and repeat them with `--only`.
- **Finger timing is not exact.** Swipes are sent with `adb shell input`, and each command needs some milliseconds to start.
- **Emulator only for now.** The script opens Android's Settings and keeps the screen on, so we did not run it on a personal phone.
- **Three runs are few.** They show large differences. For small ones use `--repeats` or `--long`.
- **Five minutes can show steady growth, but not rule out a slow leak.** Use `--minutes 30`. What we found: [the memory run](TESTING.md#memory-in-a-long-run).
- **The reveal depends on the day.** The server chooses the rarity. `--only reveal` measures all three.
- **Only tested on Windows.** It is written to run on macOS and Linux too.
