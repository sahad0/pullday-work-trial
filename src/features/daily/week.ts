import type { ServerCollection, ServerMe } from '@/api/types';
import { addDays } from '@/utils/day';

export type DayStatus = 'done' | 'today' | 'missed' | 'empty';
export type WeekDay = { day: string; status: DayStatus };

// The last 7 days, today last. GET /me has no history, but every finished day gives one card,
// so the days the cards were won tell which days were finished.
export function buildWeek(me: ServerMe, collection: ServerCollection): WeekDay[] {
  const { lastCompletedDay, today } = me;
  const wonOn = new Set(collection.items.map((item) => item.acquiredDay));
  const isDone = (day: string) => lastCompletedDay !== null && day <= lastCompletedDay && wonOn.has(day);

  return [6, 5, 4, 3, 2, 1, 0].map((daysAgo) => {
    const day = addDays(today, -daysAgo);
    if (isDone(day)) return { day, status: 'done' };
    if (daysAgo === 0) return { day, status: 'today' };
    // Only the day that ended the streak is marked. A row of crosses would feel like blame.
    return { day, status: isDone(addDays(day, -1)) ? 'missed' : 'empty' };
  });
}
