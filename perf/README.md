# Performance test

One script drives both builds through the same paths on an Android device, and a second one makes the before/after report. It needs Node 22 or newer and `adb`. Nothing to install with npm.

- **Results:** [`RESULTS.md`](RESULTS.md)
- **What we found and changed because of it:** [`TESTING.md`](TESTING.md)
- **Raw files of the official runs:** [`results/official-starter/starter/`](results/official-starter/starter) and [`results/official-ours/ours/`](results/official-ours/ours)

## What is in git

Only the two official runs, one for each build: the text of `gfxinfo`, `framestats`, `meminfo` and the threads for every run, the marks, the control, the cold starts, the long run as CSV, `device.json` and `summary.json`. Of the screenshots, only the three that the report shows. The other screenshots and all trial runs stay on our PC. `TESTING.md` has numbers from those trials, so their raw files are not here.

## Run it

Start one device (see below), then from the root of the repo. **Cold boot the emulator before each of the two builds**, and wait at least 60 seconds after it has started. The official runs did the same:

```
node perf/run.mjs --apk <starter.apk> --build starter --device emulator-5556 --label my-run
   (cold boot, wait 60 seconds)
node perf/run.mjs --apk <ours.apk> --build ours --device emulator-5556 --label my-run
node perf/report.mjs --label my-run
```

The report is then in `results/my-run/RESULTS.md`. Without `--label`, `report.mjs` reads the two official runs and writes `RESULTS.md` and `charts/` in this folder. The explaining text is only in that one, because it is about those runs.

How the starter was built: `TESTING.md`, entry B1. How to build ours: the `README.md` of the repo.

| Option | Meaning |
|---|---|
| `--apk` | The release APK. Both builds have the same package id, so the script removes the one that is installed. |
| `--build` | `starter` or `ours`. |
| `--device` | A name from `adb devices`. Can be left out when only one device is connected. |
| `--only` | Some paths only, with commas between them: `coldstart`, `fling`, `challenge`, `reveal`, `probes`, `sustained`. The other results stay. Without it, the old results of this build are replaced. |
| `--minutes` | Length of the long run. Default 5. |
| `--repeats` | Measured runs of fling and challenge. Default 5. The reveal takes at most 3 for each rarity. |
| `--label` | Name of the device folder. Default: model and API level. Use one for a second setup, such as `emulator-software`. |
| `--trial` | A text that marks the report as not final. |

`adb` is taken from `ANDROID_HOME` or `ANDROID_SDK_ROOT`, and else from `PATH`. The scripts were only tested on Windows.

**Time:** about 17 minutes for the starter and 27 minutes for ours. Do not touch the device while it runs. Close other emulators, builds and browsers first: they change the numbers a lot.

**Our build needs internet.** The script signs in as `collector@pullday.test` by typing on the sign-in screen. This account owns 300 cards, like the user of the starter. The challenge is made new again with "Reset today" in the developer menu, so nobody else should use this account during a run. The starter also loads its pictures from the internet.

## The emulator

API 34 Google APIs image, 2 cores, 2 GB RAM, 1080x2400 at 420 dpi.

**Android Studio** (labels can differ between versions):

1. Device Manager > **+** > Create Virtual Device > **Pixel 7**.
2. System image: API **34**, Services **Google APIs**. `x86_64` on Intel and AMD, `arm64-v8a` on an Apple Silicon Mac.
3. Additional settings: **CPU cores 2**, **RAM 2 GB**, Graphics **Automatic**, Default boot **Cold**.

**Command line** (`sdkmanager`, `avdmanager` and `emulator` are in the Android SDK):

```
sdkmanager "system-images;android-34;google_apis;x86_64"
avdmanager create avd -n pullday_review_api34 -k "system-images;android-34;google_apis;x86_64" -d pixel_7
```

Set these in `.android/avd/pullday_review_api34.avd/config.ini` in your user folder:

```ini
hw.cpu.ncore=2
hw.ramSize=2048
hw.lcd.width=1080
hw.lcd.height=2400
hw.lcd.density=420
hw.gpu.enabled=yes
hw.gpu.mode=host
```

```
emulator -avd pullday_review_api34 -port 5556 -no-snapshot -no-boot-anim
```

`-no-snapshot` makes it a cold boot. Close it with `adb -s emulator-5556 emu kill`. Wait at least 60 seconds after the start before you measure.

## What it does

Same for both builds: a fresh install, the same compile state, and a new app process before every run. Runs that are thrown away: the first cold start and one warm-up of each path, because they fill the picture cache on disk. All movements, pauses and counts are constants in [`lib/config.mjs`](lib/config.mjs).

**Compile state: `verify`.** This is what a plain `adb install` gives, so it is what you get by hand. `speed-profile` needs a usage profile, and a fresh install has no real one.

**The control.** In our trial the emulator became several times slower after about 45 minutes, for every app, until a cold boot. We do not know why. So at the start and after every path the script scrolls Android's own Settings, which has nothing to do with our app. When its p90 gets 1.5 times slower, the terminal and the report say so, and the numbers should be thrown away. In the official runs it stayed between 17 and 21 ms.

| Path | What happens |
|---|---|
| `coldstart` | 11 cold starts with `am start -S -W`, then 6 more with screenshots until the main element is drawn. The first of each is dropped. |
| `fling` | 11 hard flings in the collection, and 3 times a finger that stops the moving list. |
| `challenge` | 8 swipes: left, right, up. In ours also sending the day, the streak and the real reveal. |
| `reveal` | Only ours: the reveal of a common, rare and holo card, from the developer menu. |
| `probes` | A second swipe 100 ms after the first, a short fast flick, and 8 normal swipes. How many cards are graded? |
| `sustained` | 5 minutes: fling, open a card, back, fling, Today, collection. Memory every 10 seconds. |

The builds differ in three places, marked `ONLY OURS` in the code: signing in, starting the challenge from its own button and resetting it, and the reveal.

Test IDs are read with `uiautomator dump`, only between measurements. It cannot read a screen that never stands still. Our Today screen has a flame that keeps moving, so the script finds `today-button` from the place of the tab bar, and does not look it up.

## What the numbers mean

| Number | Meaning |
|---|---|
| Janky frames | Frames that missed their deadline, counted by Android (`dumpsys gfxinfo`). |
| Frame time p50, p90, p99 | From the start of a frame until it is finished. p90 = 90% of the frames were faster. All runs together. |
| Frames over 16.7 / 33 ms | Counted from Android's own histogram, which has every frame. It has whole milliseconds, so it counts from 17 and 34. The `framestats` rows give a second count. Those are some milliseconds higher, because Android takes some waiting time off in the histogram. They are in `summary.json`, not in the report. |
| Frames during one finger movement, longest gap | What the eye sees. A frame that was never drawn is in no percentage, but it makes a gap here. |
| CPU time | Processor time of the UI thread, RenderThread and JS thread (`mqt_v_js`) during the path. It is work done, not waiting time. |
| Computer busy | How busy the PC was. Different values for the two builds make the comparison weaker. Part of it is the emulator itself: a build that does more work also makes the PC busier. |
| `TotalTime` | From the start until the first frame of the app. It does not say that the content is there. |
| Main element is drawn | Until `swipe-progress` (starter) or the button of Today (ours) looks as it will stay. The starter's splash fades for 400 ms, and that is inside its time. Ours does not fade. Ours starts signed in: it restores the session and draws from saved data, without the network. |
| Total PSS | Memory of the app, with its share of common libraries. |
| Drawing memory | "Total GPU memory usage" of `dumpsys gfxinfo`: what Android's drawing code keeps on the graphics card, most of it as cache. Not in PSS on an emulator. |

## Limits

- **Over 16.7 ms is not the same as dropped.** On the emulator even a smooth frame often takes longer, and Android allows about 33 ms. In the collection, about 80% of the frames are over 16.7 ms in both builds.
- **RAM is 2,560 MB, not 2,048,** on current emulator versions. They raise it for API 34. The raw `device.json` has the real value.
- **Graphics card or software drawing changes all frame numbers.** Compare builds only with the same setting. It is in `device.json` under `renderer`.
- **Graphics memory is 0 in `dumpsys meminfo` on an emulator.** So graphics memory is missing from the total, and the memory of both builds looks too low. "Drawing memory" shows a part of it.
- **Empty cards are not in any number.** Look at the pictures in `RESULTS.md` (`fling.stop-0s.png` and `fling.stop-1s.png`).
- **"Downloaded" is for the whole phone,** not only this app.
- **Reading the frame list costs a little.** Android keeps only 120 frames, so the script reads them a few times during a path, at the same moments in both builds.
- **No forced garbage collection.** Without root there is no command for it. At the end of the long run the script goes to the home screen and uses `am send-trim-memory ... COMPLETE`, then waits 15 seconds.
- **Five minutes cannot prove that there is no leak.** It can show steady growth.
- **The starter has no reveal,** so there is no "before" for it.
