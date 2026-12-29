# The requirement change: undo

Everything about the mid-trial requirement change is in this folder or linked from it.

## What was asked

> users are accidentally swiping cards. we'd like them to be able to undo their most recent swipe before completing the daily challenge. the interaction should feel natural and consistent with the rest of the experience. leaving the implementation and ux up to you.

I asked how many swipes can be undone. The answer:

> only the most recent swipe can be undone
> they can undo again after swiping a new card, but can't go back multiple cards
> once the eighth card is swiped, the challenge is complete

## What was built

![The states of the Undo key](undo-states.png)

- An **Undo key** sits between the card and the three grade keys.
- It is on for **3 seconds** after each swipe, then pale. Each new swipe starts the time again.
- A line under the key runs out with the time. The first time only, a badge counts 3, 2, 1.
- The card comes back from the side it left.
- No key before the first swipe and none after the 8th swipe.

## Checklist

| What was asked | State | Proof |
| --- | --- | --- |
| Undo the most recent swipe | Done | `removeAnswer` in `progress.ts`; `progress.test.mjs` |
| Only the most recent, never two cards back | Done. After an undo the key is off until the next swipe | `useUndoWindow.test.mjs`, `swipe.test.mjs` |
| Undo again after swiping a new card | Done | `useUndoWindow.test.mjs`; tried on the emulator |
| Not after the 8th swipe: the day is complete | Done. The key is gone, and storage refuses the undo | `progress.test.mjs`; tried on the emulator |
| Natural and consistent with the rest | The key has the shape and the fade of the grade keys. The card returns the way it left | The picture above and the recording |
| A card is never graded twice (the brief) | Still true. An undone card is graded again only after its answer was removed | `swipe.test.mjs` |
| Kill the app: nothing lost, nothing counted twice (the brief) | Still true, after a later fix. In the first build with undo, a swipe made while JavaScript was blocked was lost when the app was killed. Now the UI thread saves each swipe when the card has left, and each undo when JavaScript has handled the key (it does nothing while JavaScript is blocked). After a restart there is no undo | Tried on the emulator: [perf/TESTING.md, "Blocked and killed"](../perf/TESTING.md#blocked-and-killed) |
| The server | Not changed. Answers are sent only when the day is complete | – |

## How it was checked

- Lint, TypeScript and Prettier are clean. 129 unit tests pass (118 before the later fix).
- On the reviewers' emulator (API 34, 2 cores, 2 GB) with the release build, from a cold start, twice:

| Check | Result |
| --- | --- |
| No key on the first card | Pass |
| First swipe: the badge counts 3, 2, 1 and the line runs; the key is pale after 3 seconds | Pass |
| Second swipe: the line only, no badge | Pass |
| Undo: the card is back, the count goes from 2 to 1 | Pass |
| Six fast swipes: each one starts the line again | Pass |
| 8th swipe: the key is gone, one reveal, the streak goes from 12 to 13 | Pass |
| No crash and no error in the log | Pass |

## Performance

Only the swipe screen was measured again. Janky frames did not rise (4.09% → 1.1%). CPU time rose from 2,390 to about 3,400 ms, because the time line draws for 3 seconds after each swipe. All numbers and the raw files: [performance/](performance/README.md).

## Not done, and not tried

- No undo after the app was closed.
- Not tried with a screen reader. The code gives a screen reader user no time limit.
- With reduced motion the key has no time line. Not tried on the final build.
- Haptics were not checked on a real phone.

## Where the rest is

| What | Where |
| --- | --- |
| The code | [Pull request 1](https://github.com/sahad0/pullday-work-trial/pull/1) |
| The APK with undo | [The `undo` release](https://github.com/sahad0/pullday-work-trial/releases/tag/undo): `pullday-release-undo.apk` |
| Performance of the swipe screen, with the raw files | [performance/](performance/README.md) |
| Why it is built this way, and what it costs | [DECISIONS.md, section 2](../DECISIONS.md#2-the-decisions-that-matter) |
| The 3 second rule | [`useUndoWindow.ts`](../src/features/daily/useUndoWindow.ts) |
| Taking the answer out of storage | [`progress.ts`](../src/features/daily/progress.ts) |
| The card that comes back | [`useSwipeCard.ts`](../src/features/daily/useSwipeCard.ts) |
| The key, its line and its badge | [`UndoKey.tsx`](../src/features/daily/UndoKey.tsx), [`UndoTimeLine.tsx`](../src/features/daily/UndoTimeLine.tsx), [`UndoBadge.tsx`](../src/features/daily/UndoBadge.tsx) |
