# Requirements checklist

Every requirement in the brief, where it is answered, and its state. Section numbers refer to `DECISIONS.md`.

| The brief asks | Our answer | State |
|---|---|---|
| Take over the starter and fix it | Section 1 | Done |
| A real hosted backend, no mock or fake | Section 4 | Done |
| 8 cards a day; swipe left, right or up; every swipe is final and shows right or wrong | Section 4 | Done |
| The swipe follows the finger, respects a fast flick, can be caught mid-flight, shows its direction before release | UI-thread gesture (section 1) | Done |
| A first-time user knows what to do | A hand hint on the first card, or a text with reduced motion | Done |
| A swipe is never graded twice | Section 1 | Done |
| An accessible way to grade | Three buttons under the card | Done |
| One new server-chosen card as reward, with a reveal that responds to touch | Section 4 | Done |
| The reward is saved exactly once, even if the app is killed during the reveal | Section 4 | Done |
| Reduced motion is respected | Read at app start (section 10) | Done |
| The whole catalogue, cards not owned greyed out, search and sort, a tap opens details | Binder and Card page | Done |
| About 2,000 cards, smooth on a cheap Android, also flung hard and stopped | Section 1; `perf/RESULTS.md`, "Collection" | Measured on the emulator: 3.2% janky frames, 11.5% in the starter. Not measured on a real phone |
| A failed photo shows a placeholder | Section 1 | Done |
| The day is the user's local day | Section 3 | Done |
| Changing the phone's clock does not change the streak | Section 3 | Done online; offline gaps in section 10 |
| The whole challenge works offline and counts once, for the day it was done | Section 3 | Done. Known issue, emulator only: after airplane mode with Wi-Fi off, the app must be restarted before it is sent (section 10). A real phone does not need it |
| Whether the reward shows offline is our call | Section 3: only after the server answers | Done |
| Kill, background and phone call resume | Section 3 | Done, except a half-done challenge after midnight (section 10) |
| A lost network answer still gives exactly one finish | Section 4 | Done |
| Five test accounts | Rebuilt at the first sign-in of a day, unless a challenge was finished that day | Done |
| One platform capability, with a reason | Section 5 | Done |
| Loading, empty, error and offline states on every data screen | All that apply, on Today, Challenge, Binder and Card | Done |
| Touch targets, contrast, screen reader labels; nothing clips at the largest font | Section 7 | Checked on an emulator |
| Expo managed workflow with development builds | `android/` is generated, not committed | Done |
| Android required, iOS in principle | Section 8 | Emulator only; real phone not done yet |
| Clearly a test app | Named "Pullday (test)", TEST band on icon and splash | Done |
| Developer menu: time ±1 day, server URL, reset today, block JS 2 s | Settings → Developer menu with a test account; hold "pullday" on sign-in 2 s; or the link `pullday-test://dev-menu` | Done |
| Contract changes are listed | Section 9 | Done |
| README: a fresh clone runs in under 10 minutes | | Done on Windows: about 5 minutes, with JDK 17 set up and Gradle's downloads already there |
| Performance script; before and after numbers; 5-minute memory run; cold start; raw output | `perf/run.mjs`, `perf/README.md`, `perf/RESULTS.md`, `perf/results/`; section 1 | Done on an emulator with 2 cores and 2,560 MB RAM (the emulator's minimum for API 34). Not on a real phone |
| Release APK, and a recording on a real phone | | Not done yet |
| One requirement change during the trial | | Not received yet |

