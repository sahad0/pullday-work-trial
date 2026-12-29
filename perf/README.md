# Performance test

One script drives a release build of the app on an Android emulator and measures it. A second script puts the starter (before) and our build (after) next to each other.

- What came out: [RESULTS.md](RESULTS.md)
- What was tested by hand, and the rare cases: [TESTING.md](TESTING.md)

## What you need

- **Node 22 or newer.** The script needs no `npm install`.
- **The Android SDK,** with `ANDROID_HOME` set to it. It has `adb` and the emulator.
- **Internet.** Our build signs in with a test account.
- **The emulator:** API 34 Google APIs image, 2 CPU cores, 2 GB RAM, 1080x2400 at 420 dpi.
- **The two APKs.** Put them in any folder and give the path with `--apk`.

**Both APKs:** [the `final14` release on GitHub](https://github.com/sahad0/pullday-work-trial/releases/tag/final14)

| | Starter (before) | Ours (after) |
|---|---|---|
| File | `pullday-starter-release.apk` | `pullday-release-final14.apk` |
| Size | 53,831,901 bytes | 66,642,262 bytes |
| Built from commit | `8e0f1db` | `3df371a` |

**The newest build** is `pullday-release-card-details.apk`, with the card details page: 96,386,947 bytes, SHA-256 `9471c02ca9ba6081c7a2661c33f80961abeb91435c5fba19b5ceed2ba50d0bca`, in [the `card-details` release](https://github.com/sahad0/pullday-work-trial/releases/tag/card-details). Only its card page was measured, one run: [pull request #6](https://github.com/sahad0/pullday-work-trial/pull/6). **The build before it** is `pullday-release-swipe-saved.apk`: undo, and a swipe that is saved while JavaScript is blocked. 66,660,914 bytes, SHA-256 `a3039ebbedc97d948bf1e75a9b07bec3d0cb0a181600651299ec9c4bde0e4d62`, in [the `swipe-saved` release](https://github.com/sahad0/pullday-work-trial/releases/tag/swipe-saved). Only the swipe screen was measured, on an x86_64 build with the same JavaScript: [RESULTS.md](RESULTS.md#a-swipe-is-saved-while-javascript-is-blocked). The two APKs in the table are the ones of the full report.

SHA-256 of the starter: `34a936548de245e44843428829a6eed241eba7dba7b6fd3d7a44d2e7cd518189`

SHA-256 of ours: `bc38538be8d8e6d12a88c0810739200e69359b81a1431434b278f0b87ffee153`

**Make the emulator** in Android Studio:

1. Device Manager > **+** > Create Virtual Device > **Pixel 7**.
2. System image: API **34**, **Google APIs**.
3. Additional settings: **2** CPU cores, **2 GB** RAM, default boot **Cold**.

## Run it

The commands are for a Unix shell (Git Bash on Windows). `emulator -list-avds` shows the name of your emulator.

**Apple Silicon Mac and Linux:** the same commands, in a terminal. The script was tested on Windows only.

| | Emulator image | `ANDROID_HOME` is usually |
|---|---|---|
| Windows, Linux (Intel or AMD) | `x86_64` | `%LOCALAPPDATA%\Android\Sdk`, `~/Android/Sdk` |
| Apple Silicon Mac | `arm64-v8a` | `~/Library/Android/sdk` |

Both APKs have both types. Keep a Mac awake with `caffeinate -i node perf/run.mjs ...`.

1. Start the emulator with a cold boot. Wait one minute after it is ready.

   ```
   "$ANDROID_HOME/emulator/emulator" -avd <name> -port 5556 -no-snapshot
   ```

2. Measure the starter (13 minutes).

   ```
   node perf/run.mjs --apk <folder>/pullday-starter-release.apk --build starter --device emulator-5556 --label my-run
   ```

3. Close the emulator and do step 1 again. Then measure ours (15 minutes).

   ```
   node perf/run.mjs --apk <folder>/pullday-release-final14.apk --build ours --device emulator-5556 --label my-run
   ```

4. Make the report.

   ```
   node perf/report.mjs --label my-run
   ```

The report, the charts and the raw files are in `perf/results/my-run/`.

**Keep the PC quiet and do not touch the emulator.** A busy PC slows every app. The script checks this by scrolling Android's own Settings four times. About 17 ms is healthy. If a check is more than 1.5 times the fastest one, the script prints a warning, and the report starts with "Problems in this run" and says which results not to use. Then cold boot and run again.

## What the script does

| Path | What it does | What it measures |
|---|---|---|
| `coldstart` | Opens the app from zero, 6 and 4 times | Time to the first frame, and to the first screen |
| `fling` | 11 hard flings in the collection, and stops the list 3 times. 3 runs | Frames, CPU time, memory, download |
| `challenge` | 8 swipes. In ours also the reveal. 3 runs | Frames, CPU time, memory |
| `probes` | Two very fast swipes, and short flicks | Does each swipe count, and only once? |
| `sustained` | 5 minutes: scroll, open a card, go back, change tabs | Memory every 10 seconds |
| Speed check | Scrolls Android's own Settings | Is the emulator still as fast as before? |

## Options

| Option | Meaning |
|---|---|
| `--label my-run` | Name of the results folder. Always use it |
| `--only fling,challenge` | Only these paths |
| `--only reveal` | Ours: the common, rare and holo reveal, one by one |
| `--minutes 30` | A longer `sustained` run |

## Build the APKs yourself

You need JDK 17. This builds ours, from the root of the repo:

```
yarn install --frozen-lockfile
npx expo prebuild --platform android --no-install
cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,x86_64
```

On Windows, use a short folder such as `C:\pb`, and add `-Pexpo.android.cmakeObjectPathMax=230` to the last line. In a long folder the release build stops at the 260-character limit.

The APK is `android/app/build/outputs/apk/release/app-release.apk`. For the starter, do the same in a copy of commit `8e0f1db`, but install with `npm install --save-exact react-native-worklets@0.13.3 react-native-reanimated@4.7.1`. It has no lockfile, and newer versions do not compile.
