# Tested by hand

What was tried by hand, what was not, and the rare cases. The measured numbers are in [RESULTS.md](RESULTS.md). How to run the script is in [README.md](README.md).

## The final build

`pullday-release-final14.apk` on the emulator, 26 December 2026. No crash and no JavaScript error.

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

- **Half-done challenge at midnight:** if it stays open, it can be finished and counts for its own day. If it is closed and opened after midnight, the new cards replace it.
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
