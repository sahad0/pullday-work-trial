import type { Db } from './db.ts';
import { apiError } from './errors.ts';

export type User = {
  id: string;
  email: string;
  timezone: string;
  debug_offset_days: number;
  seed_kind: string | null;
  onboarded: boolean;
  today: string;
  effective_now: Date;
};

// Today is stored so that a timezone change cannot bring back an earlier day.
// greatest() ignores a null day_high_water.
export async function loadUser(sql: Db, userId: string): Promise<User> {
  const [user] = await sql<User[]>`
    update users
    set day_high_water = greatest(
      ((now() + debug_offset_days * interval '1 day') at time zone timezone)::date,
      day_high_water
    )
    where id = ${userId}
    returning id, email, timezone, debug_offset_days, seed_kind, onboarded,
      day_high_water as today,
      now() + debug_offset_days * interval '1 day' as effective_now`;
  return user;
}

export async function checkTimezone(sql: Db, timezone: string) {
  const known = await sql`select 1 from pg_timezone_names where name = ${timezone}`;
  if (known.length === 0) {
    throw apiError(400, 'invalid_timezone', 'timezone must be a known IANA name.');
  }
}

// Today in the old timezone is stored first. Inside `set`, `timezone` is still the old one.
export async function setTimezone(sql: Db, userId: string, timezone: string) {
  await sql`
    update users
    set day_high_water = greatest(
        ((now() + debug_offset_days * interval '1 day') at time zone timezone)::date,
        day_high_water
      ),
      timezone = ${timezone}
    where id = ${userId}`;
}
