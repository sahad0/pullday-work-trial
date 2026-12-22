import { currentStreak, latestCompletion } from '../daily/streak.ts';
import type { Sql } from '../shared/db.ts';
import { loadUser } from '../shared/users.ts';

export async function getMe(sql: Sql, userId: string) {
  const user = await loadUser(sql, userId);
  const latest = await latestCompletion(sql, userId, user.today);
  const [{ best }] = await sql<{ best: number }[]>`
    select coalesce(max(streak_after), 0) as best from completions where user_id = ${userId}`;

  return {
    userId: user.id,
    email: user.email,
    timezone: user.timezone,
    streak: currentStreak(latest, user.today),
    bestStreak: best,
    lastCompletedDay: latest?.day ?? null,
    today: user.today,
    todayCompleted: latest?.day === user.today,
    serverTime: user.effective_now.toISOString(),
    debugOffsetDays: user.debug_offset_days,
  };
}
