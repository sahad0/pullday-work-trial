import { addDays } from '../shared/days.ts';
import type { Db } from '../shared/db.ts';
import { TRAVEL_GRACE_HOURS } from '../shared/settings.ts';

type LatestCompletion = {
  day: string;
  streak_after: number;
  has_travel_grace: boolean;
};

export async function latestCompletion(sql: Db, userId: string, upToDay: string) {
  const [latest] = await sql<LatestCompletion[]>`
    select c.day, c.streak_after,
      coalesce(u.tz_changed_at > c.received_at, false)
        and now() - c.received_at < ${TRAVEL_GRACE_HOURS} * interval '1 hour' as has_travel_grace
    from completions c
    join users u on u.id = c.user_id
    where c.user_id = ${userId} and c.day <= ${upToDay}
    order by c.day desc
    limit 1`;
  return latest;
}

// The streak stays alive while today can still be finished.
export function currentStreak(latest: LatestCompletion | undefined, today: string): number {
  if (!latest) return 0;
  if (latest.day === today || continues(latest, today)) return latest.streak_after;
  return 0;
}

// The streak that finishing `day` gives. `latest` is the completion before that day.
export function nextStreak(latest: LatestCompletion | undefined, day: string): number {
  if (latest && continues(latest, day)) return latest.streak_after + 1;
  return 1;
}

function continues(latest: LatestCompletion, day: string): boolean {
  if (latest.day === addDays(day, -1)) return true;
  // Flying east can skip a calendar day the user never had.
  return latest.day === addDays(day, -2) && latest.has_travel_grace;
}

// A late finish for `day` can join onto days that were finished after it.
export async function recomputeLaterStreaks(sql: Db, userId: string, day: string, streak: number) {
  const later = await sql<{ day: string; streak_after: number }[]>`
    select day, streak_after from completions
    where user_id = ${userId} and day > ${day}
    order by day`;

  let previous = streak;
  for (const completion of later) {
    // Above 1 means it already continued the day before it, and that has not changed.
    const isLinked = completion.day === addDays(day, 1) || completion.streak_after > 1;
    if (!isLinked) break;
    previous += 1;
    await sql`
      update completions set streak_after = ${previous}
      where user_id = ${userId} and day = ${completion.day}`;
  }
}
