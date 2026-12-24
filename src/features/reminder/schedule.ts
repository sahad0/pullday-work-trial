// Only decides: it does not read the phone or the storage. Tested in schedule.test.mjs.
import type { ServerMe } from '@/api/types';
import type { PendingCompletion } from '@/features/daily/pending';
import { DAY, addDays, laterDay, toWallClock } from '@/utils/day';

type NextReminder = {
  at: Date;
  keepsStreak: boolean; // The streak is still there when it comes. After a missed day it is not.
};

const HOW_MANY = 3; // Also for someone who does not open the app for a few days.
const MINUTE = 60_000;
// Android can be up to an hour late. From 11 PM on, a reminder can come after midnight, when the day is missed.
const STREAK_UNTIL_HOUR = 23;

// From the clock on the wall back to the real moment. The difference is looked up near the result, so it is right when the clocks change.
function fromWallClock(wall: number, timeZone?: string): Date {
  const near = wall - (toWallClock(wall, timeZone) - wall);
  return new Date(wall - (toWallClock(near, timeZone) - near));
}

type User = Pick<ServerMe, 'today' | 'lastCompletedDay' | 'streak'>;
type Unsent = Pick<PendingCompletion, 'day' | 'deckDay'>;

// What is finished, from the saved user and the finished days that are not sent yet.
export function getProgress(phoneDay: string, user: User, unsent: Unsent[]) {
  // The day of the server never goes back, so after a flight west it can be ahead of the phone.
  const day = laterDay(phoneDay, user.today);
  const lastDone = user.lastCompletedDay ?? '';
  const todayDone = lastDone >= day || unsent.some((item) => item.day === day || item.deckDay === day);
  // The saved streak is old after a missed day, and it does not count a day that is not sent yet.
  const isKnown = unsent.length === 0 && lastDone >= addDays(day, -1);

  return { day, todayDone, streak: isKnown ? user.streak : 0 };
}

// The next days that are not finished, at the chosen time of the phone. Today only when it is still to come.
// `time` is "20:00".
export function nextReminders(now: Date, time: string, todayDone: boolean, timeZone?: string): NextReminder[] {
  const [hour, minute] = time.split(':').map(Number);
  const wallNow = toWallClock(now.getTime(), timeZone);
  const midnight = wallNow - (wallNow % DAY);
  const nextDay = todayDone ? 1 : 0; // The first day that can still be played: 0 is today.

  // One more than HOW_MANY, because today can fall away.
  return Array.from({ length: HOW_MANY + 1 }, (_, daysAhead) => daysAhead)
    .filter((daysAhead) => daysAhead >= nextDay)
    .map((daysAhead) => ({
      at: fromWallClock(midnight + daysAhead * DAY + (hour * 60 + minute) * MINUTE, timeZone),
      keepsStreak: daysAhead === nextDay && hour < STREAK_UNTIL_HOUR,
    }))
    .filter(({ at }) => at > now)
    .slice(0, HOW_MANY);
}

// `streak` is 0 when there is none, or when it is not known.
export function reminderText(cards: number, streak: number) {
  const body = streak > 0 ? `${cards} cards today. Keep your ${streak}-day streak.` : `${cards} cards today.`;
  return { title: 'Your pull is waiting', body };
}
