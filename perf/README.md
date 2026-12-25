# Performance test

One script drives both builds through the same paths on an Android device, and a second one makes the before/after report. It needs Node 22 or newer and the Android SDK (`adb` and `emulator`). The scripts themselves need no `npm install`; building the APKs does.

- **Results:** [`RESULTS.md`](RESULTS.md)
- **What we found and changed because of it:** [`TESTING.md`](TESTING.md)
- **Raw files of the official runs:** [`results/official-starter/starter/`](results/official-starter/starter) and [`results/official-ours/ours/`](results/official-ours/ours)

## What is in git

Only the two official runs, one for each build: the text of `gfxinfo`, `framestats`, `meminfo` and the threads for every run, the marks, the control, the cold starts, the long run as CSV, `device.json` and `summary.json`. Of the screenshots, only the three that the report shows. The other screenshots and all trial runs stay on our PC. `TESTING.md` has numbers from those trials, so their raw files are not here.

## Run it

The commands are for the Terminal of macOS or Linux, from the root of the repo. The scripts are written to work the same on macOS, Linux and Windows, but so far they were only run on Windows.

**1. Set the SDK paths**, in every new terminal window:

```
export ANDROID_HOME="$HOME/Library/Android/sdk"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
```

On Linux the first folder is usually `$HOME/Android/Sdk`.

**2. Get the two APKs:** see [The two APKs](#the-two-apks).

**3. Create the emulator, once:** see [The emulator](#the-emulator).

**4. Start the emulator** in a second terminal window. It keeps that window busy:

```
"$ANDROID_HOME/emulator/emulator" -avd pullday_review_api34 -port 5556 -no-snapshot -no-boot-anim
```

Wait until `adb -s emulator-5556 shell getprop sys.boot_completed` prints `1`, and then at least 60 seconds more.

**5. Measure the starter:**

```
node perf/run.mjs --apk ../starter.apk --build starter --device emulator-5556 --label my-run
```

**6. Cold boot:** close the emulator with `adb -s emulator-5556 emu kill`, then do step 4 again. The official runs did the same.

**7. Measure ours, and make the report:**

```
node perf/run.mjs --apk ../ours.apk --build ours --device emulator-5556 --label my-run
node perf/report.mjs --label my-run
```

| Step | Time |
|---|---|
| Measure the starter | about 17 minutes |
| Measure ours | about 27 minutes |
| Report | a few seconds |

These times are from our Windows PC. The first run on a new emulator can take longer.

**What you get**, in `perf/results/my-run/`:

| File | What |
|---|---|
| `RESULTS.md` | The report, both builds next to each other |
| `frame-times.svg`, `memory.svg` | The charts in it |
| `starter/` and `ours/` | Raw files, screenshots, `device.json` and `summary.json` of each build |

Always use a `--label` of your own. Without it, `report.mjs` reads our two official runs and writes `RESULTS.md` and `charts/` in this folder again. The explaining text is only in that one, because it is about those runs.

**During a run:**

- Do not touch the emulator. Close other emulators, builds and browsers first: they change the numbers a lot.
- **On a Mac,** use the power cable, and keep the Mac awake by putting `caffeinate -i` in front of the command: `caffeinate -i node perf/run.mjs ...`. Leave the emulator window visible.
- **Our build needs internet.** The script signs in as `collector@pullday.test` by typing on the sign-in screen. This account owns 300 cards, like the user of the starter. The challenge is made new again with "Reset today" in the developer menu, so nobody else should use this account during a run. The starter also loads its pictures from the internet.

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
| `--stop-when-slow` | Stops at the first control that shows a slowed device. Off by default. See [below](#if-the-device-slows-down). |
| `--password` | Password of the test accounts. Default: read from the `README.md` of the repo. |

`adb` is taken from `ANDROID_HOME` or `ANDROID_SDK_ROOT`, then from `PATH`, then from the usual SDK folder of Android Studio. The first line of a run says which one it uses.

| Exit code of `run.mjs` | Meaning |
|---|---|
| 0 | All chosen paths were measured. The device can still have slowed down: read the last lines. |
| 1 | A path stopped, or the script could not start. |
| 2 | `--stop-when-slow` found a slow device. Paths may be missing. |

## If the device slows down

**What the control is.** At the start and after every path, the script scrolls Android's own Settings and measures the frame times. Settings has nothing to do with our app. When Settings gets slower too, the device got slower and not the app.

**Why it is there.** In our trial the emulator became several times slower after about 45 minutes of heavy use, for every app, until a cold boot. We do not know why. Other work on the computer can do the same.

**When it counts as slow:** its p90 is more than 1.5 times the fastest control under the same `--label`, of both builds. In the official runs it stayed between 17 and 21 ms.

**What you see:**

- The terminal warns at once. The last lines of the run say after which step it was slow, the values, and which results not to use. The same is in `summary.json` under `slowed`.
- The report has a warning at the top. A result is marked "device had slowed, repeat" when the control before or after its path was slow.
- With `--stop-when-slow`, the run stops at the first slow control with exit code 2.

**What to do:**

1. Close other programs. Cold boot the emulator (steps 6 and 4 above: `-no-snapshot`) and wait 60 seconds.
2. Run again. To repeat only the spoiled paths, use the same `--label` and add `--only`, for example `--only challenge,reveal`. The last line of the run gives you the exact words.
3. Make the report again.

**What it cannot see:** the very first control has nothing to compare with. If the device is slow from the beginning and stays slow, there is no warning. The script does warn when the device has been on for more than 15 minutes. So start with a cold boot, and compare your first control with the later ones.

## The two APKs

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

## The emulator

API 34 Google APIs image, 2 cores, 2 GB RAM, 1080x2400 at 420 dpi.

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

Start it as in step 4 above. `-no-snapshot` makes it a cold boot. An emulator made in Android Studio has its own name: `"$ANDROID_HOME/emulator/emulator" -list-avds` shows it.

**Check it:** `adb -s emulator-5556 shell "nproc; wm size; wm density; getprop ro.product.cpu.abi"` must give 2, 1080x2400, 420, and `arm64-v8a` or `x86_64`.

**Compare only the two builds of one run, on one computer.** Even here, the same APK gave different values in two runs: see the end of [`RESULTS.md`](RESULTS.md). On an Apple Silicon Mac the processor, the graphics and the image are different from ours, so your values will differ from the official ones. The difference between the two builds is what counts. We did not measure on a Mac.

## What it does

Same for both builds: a fresh install, the same compile state, and a new app process before every run. Runs that are thrown away: the first cold start and one warm-up of each path, because they fill the picture cache on disk. All movements, pauses and counts are constants in [`lib/config.mjs`](lib/config.mjs).

**Compile state: `verify`.** This is what a plain `adb install` gives, so it is what you get by hand. `speed-profile` needs a usage profile, and a fresh install has no real one.

**The control** tells you when the device itself got slower: see [If the device slows down](#if-the-device-slows-down).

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
| Computer busy | How busy the computer was, "PC busy" in the report. A dash if Node cannot read it. Different values for the two builds make the comparison weaker. Part of it is the emulator itself: a build that does more work also makes the PC busier. |
| `TotalTime` | From the start until the first frame of the app. It does not say that the content is there. |
| Main element is drawn | Until `swipe-progress` (starter) or the button of Today (ours) looks as it will stay. The starter's splash fades for 400 ms, and that is inside its time. Android removes ours with its own fade of about 350 ms, and Today's parts wait 450 ms after the first render, so both are inside our time. The poster behind the button still moves for about 0.2 to 0.6 seconds after the end. Ours starts signed in: it restores the session and draws from saved data, without the network. |
| Total PSS | Memory of the app, with its share of common libraries. |
| Drawing memory | "Total GPU memory usage" of `dumpsys gfxinfo`: what Android's drawing code keeps on the graphics card, most of it as cache. Not in PSS on an emulator. |

## Limits

- **Over 16.7 ms is not the same as dropped.** On the emulator even a smooth frame often takes longer, and Android allows about 33 ms. In the collection, 78% (starter) and 87% (ours) of the frames are over 16.7 ms.
- **RAM is 2,560 MB, not 2,048,** on current emulator versions. They raise it for API 34. The raw `device.json` has the real value.
- **Graphics card or software drawing changes all frame numbers.** Compare builds only with the same setting. It is in `device.json` under `renderer`.
- **Graphics memory is 0 in `dumpsys meminfo` on an emulator.** So graphics memory is missing from the total, and the memory of both builds looks too low. "Drawing memory" shows a part of it.
- **Empty cards are not in any number.** Look at the pictures in `RESULTS.md` (`fling.stop-0s.png` and `fling.stop-1s.png`).
- **"Downloaded" is for the whole phone,** not only this app.
- **Reading the frame list costs a little.** Android keeps only 120 frames, so the script reads them a few times during a path, at the same moments in both builds.
- **No forced garbage collection.** Without root there is no command for it. At the end of the long run the script goes to the home screen and uses `am send-trim-memory ... COMPLETE`, then waits 15 seconds.
- **Five minutes cannot prove that there is no leak.** It can show steady growth.
- **The starter has no reveal,** so there is no "before" for it.
