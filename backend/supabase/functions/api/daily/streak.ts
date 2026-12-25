import { addDays, dayInTimezone } from '../shared/days.ts';
import type { Db } from '../shared/db.ts';

type FinishedDay = { day: string; timezone: string; received_at: Date };

// Newest first. The functions below expect this order.
export async function finishedDays(sql: Db, userId: string) {
  return sql<FinishedDay[]>`
    select day, timezone, received_at from completions
    where user_id = ${userId}
    order by day desc`;
}

export function currentStreak(days: FinishedDay[], today: string) {
  const daysSoFar = days.filter((finished) => finished.day <= today);
  const lastDay = daysSoFar[0]?.day;
  // Today can still be finished, so a streak that ends yesterday is alive.
  if (lastDay !== today && lastDay !== addDays(today, -1)) return 0;
  return streakLengths(daysSoFar)[0];
}

export function bestStreak(days: FinishedDay[]) {
  return Math.max(0, ...streakLengths(days));
}

// The length of every streak, newest first.
function streakLengths(days: FinishedDay[]) {
  const lengths: number[] = [];
  for (let i = 0; i < days.length; i++) {
    if (i > 0 && continues(days[i], days[i - 1])) lengths[lengths.length - 1] += 1;
    else lengths.push(1);
  }
  return lengths;
}

function continues(prev: FinishedDay, cur: FinishedDay) {
  const nextDay = addDays(prev.day, 1);
  if (cur.day === nextDay) return true;
  // Flying east can skip a calendar day. It was still the next day in the place they left.
  return (
    cur.day === addDays(prev.day, 2) && dayInTimezone(cur.received_at, prev.timezone) === nextDay
  );
}
