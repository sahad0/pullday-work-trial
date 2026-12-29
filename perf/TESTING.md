# Tested by hand

What was tried by hand, what was not, and the rare cases. The measured numbers are in [RESULTS.md](RESULTS.md). How to run the script is in [README.md](README.md).

## The final build

`pullday-release-final14.apk` on the emulator, 26 December 2026. Later builds: undo in [requirement-change/](../requirement-change/README.md), the saved swipe in "Blocked and killed" below. No crash and no JavaScript error.

| Tried | Result |
|---|---|
| The keys after a right and a wrong answer | Pass |
| Three very fast swipes | Pass: 3 counted |
| A key press in place of a swipe | Pass |
| Largest font (2.0) in the challenge | Pass: nothing cut off |
| Screen reader (TalkBack) on: labels, and a double tap on a key | Pass |
| Reduced motion: challenge and reveal | Pass |
| 5 cards sorted, 2 of them offline, app killed, opened offline | Pass: goes on at card 6 |
| All 8 finished offline, then online again | Pass: sent by itself, streak 12 to 13, once |
| Killed in the middle of the reveal | Pass: the reveal comes again, the card is won once |
| 30 seconds in the background | Pass: the same card |
| Collection: search, sort, fling and stop, open a card | Pass |
| Collection offline, newest first | Pass: saved cards are shown |
| Collection offline, after another sort was chosen | **Fail:** empty, with the offline note. Not fixed |
| Sign-in against a wrong server | Pass: a clear error, and the server can be changed back |

## Blocked and killed

A swipe must stay saved when the app is killed while JavaScript is busy. Release builds on the emulator, 29 December 2026. **Before** is commit `2a1b427`. **After** is `pullday-release-swipe-saved.apk`, unless the row says otherwise.

| JavaScript blocked, then killed | Before | After |
|---|---|---|
| One swipe | **Lost** 6 of 6 | Pass: kept 7 of 7 |
| Three fast swipes | **Lost** 3 of 3 | Pass: kept 3 of 3 |
| The 8th swipe | **Lost** in the one try | Pass 3 of 3: owned cards 12 to 13 and still 13 after two more starts, the reveal comes, nothing left to send |
| The 8th swipe, offline | Not tried | Pass in the one try: one finish waits, also after a second start. Online again it is sent, once |
| Undo pressed while JavaScript is blocked | Not tried | Nothing happens, and the swipe stays: 2 of 2 (earlier build of the fix) |
| Undo pressed in the last moment before the block | Not tried | **Can fail:** the undo was missed 2 of 4 times (earlier build of the fix) |

| JavaScript not blocked | Before | After |
|---|---|---|
| Undo, the app killed about 0.8 s later | Not tried | Pass: the undo stayed 6 of 6 |
| Undo, the app killed at once (0.02 to 0.35 s) | The undo was missed 3 of 10 times (two more tries not counted: the count could not be read after an Android "not responding" dialog) | **Can fail:** missed 4 of 11 times (earlier build of the fix) |
| Update from the old build in the middle of a challenge | – | Pass 4 of 4: goes on at the same card, and the day counts once (same JavaScript as the handed-in APK). A fifth try is not counted: the set-up swipes on the old build were not taken (2 instead of 5), so the day was not finished. The new build kept the 2 |

**To run it by hand:**

1. Open the challenge and sort some cards. For the 8th swipe: seven.
2. Open the developer menu: `adb shell am start -a android.intent.action.VIEW -d "pullday-test://dev-menu" test.pullday.starter`. Scroll down to "Block JS".
3. Press it. The menu closes, and the block runs from 1 to 3 seconds after the press.
4. Swipe inside the block, wait until the card has left, and kill the app before the block ends: `adb shell am force-stop test.pullday.starter`.
5. Open the app and the challenge. The counter shows the swipe. After the 8th, the reveal waits instead.

By hand the time is short. We sent steps 3 and 4 as one `adb shell` line. The places are for 1080x2400:

```
adb shell "input tap <x> <y of Block JS>; sleep 1.15; input swipe 540 1250 120 1250 250; sleep 0.4; am force-stop test.pullday.starter"
```

- **Use swipes of 250 ms.** Of the 100 ms ones the emulator's app missed 14 of 70, also before the fix and without a block or a kill.
- **Do not kill earlier.** A swipe is saved when the card has left, up to 350 ms after the finger is up (150 ms with reduced motion).
- **For undo:** swipe, wait 0.8 s, press Undo, see the card come back, kill.
- **Not checked:** the network (we read the counts in the app), a real phone, arm64, iOS.

## Earlier builds

- **Pixel 7a (Android 17):** sign-in, swiping, airplane mode, Today and the reminder. This found the sign-in form that jumped and the fast swipes that were lost. Both are fixed.
- **Emulator:** introduction, slow network, a broken photo (shows a placeholder), a blocked reminder, and every screen at the largest font.

## Not tested

- iOS.
- Speed on a real phone.
- A screen reader by ear, a phone call, a real split screen, a foldable.
- Most screens on small phones and tablets.
- The script on macOS and Linux.

## Rare cases in detail

Most of this comes from reading the code, not from a test.

- **Half-done challenge at midnight:** if it stays open, it can be finished and counts for the day of the 8th swipe, so the new day. If it is closed and opened after midnight, the new cards replace it.
- **Clock set back, offline:** cards loaded on a day but not played can be finished the next day only if the user stays offline and sets the phone's date back before opening the app. It repairs one missed day, once. It ends the moment the phone goes online, because the new day's cards replace the old ones.
- **Clock set forward, offline:** works only in a challenge that is already open. The same cards never finish two days.
- **Flying west:** the day never goes back, so there is no second set of cards.
- **Flying east over a date:** the streak goes on only if the next finish arrives in time.
- **Lost answer:** the server saved the finish, but the phone did not hear it. The phone sends it again and gets the same card.
- **Signing out:** a half-done challenge starts again at card 1. An unsent day is lost, and the app warns first.
- **Expired login:** the user signs in again. Unsent work stays on the phone and is then sent.
- **One test account on two phones:** the first sign-in of a day rebuilds the account. The other phone's finish can then be refused. Normal accounts are never rebuilt.
- **Reminder on two phones:** a finish on one phone does not stop the reminder on the other.

## Limits of the method

- An emulator is not a phone. Compare the two builds, not the values with a real phone.
- The emulator raises 2 GB RAM to 2,560 MB.
- Three runs show large differences, not small ones.
- Five minutes cannot rule out a slow leak.
- Memory leaves out graphics memory on an emulator. "Drawing memory" shows a part of it.
- A blank tile is a fast frame. Look at the screenshots too.
