import type { WonCard } from '@/api/types';
import { addDays } from '@/utils/day';

export type DayStatus = 'done' | 'today' | 'missed' | 'empty';
export type WeekDay = { day: string; status: DayStatus };

// The last 7 days, `today` last. GET /me has no history, but every finished day gives one card,
// so the days the cards were won tell which days were finished. `unsentDay` is finished too, but the server
// does not know it yet. From the day after it must not look missed.
export function buildWeek(
  today: string,
  lastCompletedDay: string | null,
  wonCards: WonCard[],
  unsentDay?: string,
): WeekDay[] {
  const wonOn = new Set(wonCards.map((card) => card.acquiredDay));
  const isDone = (day: string) =>
    (lastCompletedDay !== null && day <= lastCompletedDay && wonOn.has(day)) || (day === unsentDay && day < today);

  return [6, 5, 4, 3, 2, 1, 0].map((daysAgo) => {
    const day = addDays(today, -daysAgo);
    if (isDone(day)) return { day, status: 'done' };
    if (daysAgo === 0) return { day, status: 'today' };
    // Only the day that ended the streak is marked. A row of crosses would feel like blame.
    return { day, status: isDone(addDays(day, -1)) ? 'missed' : 'empty' };
  });
}

// The streak and the week as one sentence for a screen reader.
export function spokenStreak(streak?: number, week?: WeekDay[]): string {
  if (streak === undefined) return 'Loading your streak';
  if (!week) return `${streak} day streak`;
  const done = week.filter((day) => day.status === 'done').length;
  const doneToday = week.at(-1)?.status === 'done';
  return `${streak} day streak. You finished ${done} of the last 7 days. Today is ${doneToday ? 'done' : 'not done yet'}.`;
}
