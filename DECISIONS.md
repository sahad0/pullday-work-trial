# Decisions

A checklist of every requirement in the brief, with its state, is in `REQUIREMENTS.md`.

## 1. What was fixed in the starter, and how it was found

We started from the testers' complaints in `KNOWN_ISSUES.md`, read the code for each cause, and used the app on an emulator. Numbers will be added after measuring.

| Complaint | Cause in the code | Fix |
|---|---|---|
| "collection screen lags" | Every tile downloaded the full photo, 1 to 4 MB. All 1,993 cards sat in memory in an untuned list. Tiles drew again on every change, and each searched the list of owned cards. | A script makes two small copies of each photo once (360 px for the grid, 1080 px for one card). Pages of 100 from the server in a recycling list. Memoised tiles. |
| "swiping feels sticky" | The swipe ran on the JS thread and ignored the speed of the finger. | Gesture and animation on the UI thread; a fast flick counts. |
| "graded two cards at once" | A card could be swiped again while flying out. | A touch catches a flying card. It is graded once, after it leaves the screen. |
| "some cards are just blank" | A failed photo left an empty tile. | A placeholder, with the card's name. |
| "names overlap at large font" | Fixed heights around text that grows. | Text follows the system size with a limit per style. |
| "slower the longer I use it" | Listeners were never removed. | Removed when the screen closes. |
| Things go wrong when interrupted | Answers lived only in memory. The day was the UTC day of the phone's clock. There was no server. | Each swipe is saved at once. The server decides the day. |

## 2. What was built, in what order

1. The backend, with tests against the hosted server.
2. App foundation: theme, API client, sign-in.
3. Today, Challenge, Reveal and Card screens.
4. Binder, paged from the server.
5. Offline sending, the reminder, the developer menu.
6. Final looks, review fixes, and the change to one day of cards.

One commit (`947e36f`) has 164 files: moving the screens to the real server touched files that do not compile without each other.

## 3. The rules for day, clock and offline

**The server decides the day, the streak, the cards and the reward. The phone only shows them.**

- **Today** is the server's clock read in the user's time zone. It never goes back. A finish counts for the local day of the 8th swipe.
- **Phone clock changed:** online, nothing happens; the server's answers carry its time and the phone corrects itself. Offline, a finish is never dated before the day of its cards, and a day that has not started is refused.
- **Time zone, west:** the day does not go back. One long day, no second set of cards.
- **Time zone, east, a date skipped:** the skipped date gives no card and no count. The streak continues only if the next finish arrives while it is still the next day in the place the user left. So no real day was left empty, and a faked time zone cannot bring back a missed day.
- **Offline:** the phone holds one day of cards. Once loaded, the whole challenge works offline, and each swipe is saved at once. The finish waits on the phone, is sent by itself, and counts for its own day however late it arrives.
- **Today's card while offline:** not shown. Only the server may pick it, so Today says "saved." and the reveal plays when the server has answered.
- **Order:** send the finish, reveal its card, then the next pull. There is never more than one card waiting.
- **Tried and removed:** downloading tomorrow's cards too (two offline days meant a card without a reveal), and forgiving any time zone change within 48 hours (it brought back a missed day).

## 4. Backend choices

- **Supabase free plan:** the given data is already Postgres, and one free service covers database, API and photos. The given `cards` table is unchanged.
- **The 8 daily cards** are a fixed shuffle: cards ordered by a hash of user + date + a server secret. Nothing to store, the same 8 every time for that day, and nobody can guess another day. *At scale:* save the 8 ids on first request.
- **The streak is counted from the finished days, never stored.** A stored counter goes wrong when an offline day arrives late. *At scale:* a cached counter, rebuilt when a late day arrives.
- **Exactly one finish and one card:** the database key is user + day, and finish and reward are saved in one step. Each finish has an id made on the phone; after a lost answer the phone sends the same id and gets the same card. The won card stays on the phone until it has been seen.

## 5. Platform capability: a daily reminder

One local notification a day at a time the user picks, only on days not finished. The app is a daily habit, and a notification is the one thing that reaches the user while the app is closed. It is local because the phone already knows if today is done, so it works offline with no push server. Permission is asked once, after the first reveal. The next 3 days are planned, so someone who stays away is reminded and then left alone. Not chosen: a widget, which needs native code per platform.

## 6. What was cut

- A rich card page. It shows set, grade and price.
- More than one offline day.
- A push server, and a limit on wrong passwords.

## 7. Design choices

- Big, bold and playful, with one thing to do per screen. Three rarity colours, each with its own reveal.
- Colours, fonts and spacing live in one theme folder.
- Text follows the system font size up to a limit per style. Giant words and the streak number are sized to fit the width.
- Light and portrait only: the starter allowed dark mode and rotation, but neither was designed.

## 8. Platform differences

| | Android | iOS |
|---|---|---|
| Tested | Emulator only | Not built |
| Reminder | Needs a channel; can arrive up to about an hour late | No channel; permission is asked only once |
| Storage | Uninstall deletes everything | The Keychain may survive an uninstall |

## 9. Contract changes

The starter's `contract.ts` is unchanged; additions are typed in `src/api/types.ts`.

- `GET /daily`: adds the server's time, the settings, and the reward when the day is finished.
- `GET /me`: adds `today`, `todayCompleted`, `bestStreak`, `onboarded`, `debugOffsetDays`.
- `Card`: adds `thumbUrl`, `largeUrl`, `placeholder`, `imageOk`.
- `POST /auth/login` accepts the time zone. `POST /daily/complete` returns `reward: null` when every card is owned.
- `GET /cards`: adds `order`, `filter`, three more sorts and a light `view=tile`. `GET /collection`: adds the day each card was won.
- New: `POST /auth/logout`, `POST /me/onboarded`, `GET /catalogue`, `GET /health`, the `/debug` routes.

## 10. What is still broken or not done

**Cheats no server can close,** because each looks like an honest offline user:
- Someone opens the app, does not play, later sets the clock back offline, plays and sends that day. It repairs one day at most.
- A challenge finished offline with the clock a day ahead, and sent on that next day, counts for the next day. Nothing is gained.
- A faked time zone can bring tomorrow's card up to a day early, once.

**Not done:**
- Performance script and numbers. No release APK, real phone test or recording yet.
- iOS and a screen reader by ear are not tested.
- The free Supabase project pauses after 7 days without use; no daily ping is set up.

**Known limits:**
- Clearing the app's storage loses an unsent offline day.
- A half-done challenge cannot be continued once it is closed after midnight.
- Offline, the Binder has only the first page of each filter.
- Reduced motion is read at app start; changing it needs a restart.
- The debug routes are on in this test build and must be off for real users.
