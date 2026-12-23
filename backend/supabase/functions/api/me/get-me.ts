import { bestStreak, currentStreak, finishedDays } from '../daily/streak.ts';
import type { Sql } from '../shared/db.ts';
import { loadUser } from '../shared/users.ts';

export async function getMe(sql: Sql, userId: string) {
  const user = await loadUser(sql, userId);
  const days = await finishedDays(sql, userId);
  const lastCompletedDay = days.find((finished) => finished.day <= user.today)?.day ?? null;

  return {
    userId: user.id,
    email: user.email,
    timezone: user.timezone,
    streak: currentStreak(days, user.today),
    bestStreak: bestStreak(days),
    lastCompletedDay,
    today: user.today,
    todayCompleted: lastCompletedDay === user.today,
    serverTime: user.effective_now.toISOString(),
    debugOffsetDays: user.debug_offset_days,
    onboarded: user.onboarded,
  };
}
