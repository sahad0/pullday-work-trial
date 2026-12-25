import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { bestStreak, currentStreak } from '../supabase/functions/api/daily/streak.ts';
import { dayInTimezone } from '../supabase/functions/api/shared/days.ts';
import {
  addDays,
  assertError,
  assertOk,
  connectToDatabase,
  newEmail,
  newUser,
  noonTimezone,
  PASSWORD,
  request,
} from './helpers.mjs';

const sql = connectToDatabase();
after(() => sql.end());

// Always 25 hours apart, so it is always at least one day earlier in Pago Pago.
const FAR_EAST = 'Pacific/Kiritimati';
const FAR_WEST = 'Pacific/Pago_Pago';

test('the day is the local day of the timezone', async () => {
  for (const timezone of [FAR_EAST, FAR_WEST, 'Asia/Kolkata', 'America/New_York']) {
    const user = await newUser(timezone);
    const me = await user.me();
    const localDay = new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(
      new Date(me.serverTime),
    );
    assert.equal(me.today, localDay, timezone);
  }
});

test('switching to a timezone where it is still yesterday does not bring yesterday back', async () => {
  const user = await newUser(FAR_EAST);
  const { day } = await user.daily();
  await user.finishToday();

  const me = await user.setTimezone(FAR_WEST);

  assert.equal(me.timezone, FAR_WEST);
  assert.equal(me.today, day);
  assert.equal(me.todayCompleted, true);
  assert.equal(me.streak, 1);
  const daily = await user.daily();
  assert.equal(daily.day, day);
  assert.equal(daily.completed, true);
});

test('a day the server has not seen yet does not go back when the timezone changes', async () => {
  const user = await newUser(FAR_EAST);
  const { today } = await user.me();
  // As if the app was last opened the day before.
  await sql`update users set day_high_water = ${addDays(today, -1)} where id = ${user.userId}`;

  assert.equal((await user.setTimezone(FAR_WEST)).today, today);
});

test('missing a day resets the streak even if the timezone changed', async () => {
  const user = await newUser();
  await user.finishToday();
  await user.moveDays(2);
  await user.setTimezone(noonTimezone(1));

  assert.equal((await user.finishToday()).streak, 1);
});

// At any time of day, one of these pairs has the east exactly one calendar day ahead of the west.
const TRAVEL_PAIRS = [
  ['America/Los_Angeles', 'Asia/Tokyo'],
  ['Pacific/Honolulu', 'Pacific/Kiritimati'],
  ['Pacific/Pago_Pago', 'Asia/Tokyo'],
];

function pickTravelPair() {
  const now = Date.now();
  // Also true in five minutes, so midnight cannot fall inside the test.
  return TRAVEL_PAIRS.find(([west, east]) => {
    const westDay = dayInTimezone(new Date(now), west);
    return [now, now + 5 * 60 * 1000].every(
      (time) =>
        dayInTimezone(new Date(time), west) === westDay &&
        dayInTimezone(new Date(time), east) === addDays(westDay, 1),
    );
  });
}

test('a traveller whose calendar skips a day keeps the streak', async (t) => {
  const [west, east] = pickTravelPair();
  t.diagnostic(`from ${west} to ${east}`);
  const user = await newUser(west);
  const { day } = await user.daily();
  await user.finishToday();
  await user.moveDays(1);
  assert.equal((await user.me()).today, addDays(day, 1));
  assert.equal((await user.setTimezone(east)).today, addDays(day, 2));

  assert.equal((await user.finishToday()).streak, 2);
  assert.equal((await user.me()).bestStreak, 2);
});

test('the streak is counted from the finished days', () => {
  const finish = (day, timezone, receivedAt) => ({
    day,
    timezone,
    received_at: new Date(receivedAt),
  });
  const la = 'America/Los_Angeles';
  const tokyo = 'Asia/Tokyo';
  const day1 = finish('2026-03-01', la, '2026-03-01T20:00:00Z');
  const day2 = finish('2026-03-02', la, '2026-03-02T20:00:00Z');
  const day3 = finish('2026-03-03', la, '2026-03-03T20:00:00Z');
  const day4 = finish('2026-03-04', la, '2026-03-04T20:00:00Z');
  // 4 March in Tokyo. In Los Angeles it is still 3 March, or already 4 March.
  const nextDayBack = finish('2026-03-04', tokyo, '2026-03-04T01:00:00Z');
  const missedBack = finish('2026-03-04', tokyo, '2026-03-04T10:00:00Z');

  assert.equal(currentStreak([], '2026-03-04'), 0);
  assert.equal(bestStreak([]), 0);
  assert.equal(currentStreak([day3, day2, day1], '2026-03-03'), 3);
  assert.equal(currentStreak([day3, day2, day1], '2026-03-04'), 3, 'today is still open');
  assert.equal(currentStreak([day3, day2, day1], '2026-03-05'), 0, 'a day was missed');
  assert.equal(currentStreak([day4, day2, day1], '2026-03-04'), 1, 'a gap');
  assert.equal(bestStreak([day4, day2, day1]), 2, 'the older run is longer');
  assert.equal(currentStreak([nextDayBack, day2, day1], '2026-03-04'), 3, 'a traveller');
  assert.equal(currentStreak([missedBack, day2, day1], '2026-03-04'), 1, 'missed in both places');
});

test('a timezone change from before the last finish does not save the streak', async () => {
  const user = await newUser();
  await user.setTimezone(noonTimezone(1));
  await user.finishToday();
  await user.moveDays(2);

  assert.equal((await user.finishToday()).streak, 1);
});

test('a timezone change does not save a streak after two skipped days', async () => {
  const user = await newUser();
  await user.finishToday();
  await user.moveDays(3);
  await user.setTimezone(noonTimezone(1));

  assert.equal((await user.finishToday()).streak, 1);
});

test('a late finish repairs the streak after a timezone change', async () => {
  const user = await newUser();
  await user.finishToday();
  await user.moveDays(1);
  const skipped = await user.daily();
  await user.moveDays(1);
  await user.setTimezone(noonTimezone(1));
  assert.equal((await user.finishToday()).streak, 1);

  assert.equal((await user.finish(skipped.day, skipped.cards)).streak, 3);
});

test('an unknown timezone name is refused', async () => {
  const user = await newUser();
  const before = await user.me();
  for (const timezone of ['Mars/Olympus', '', '+05:30', "Asia/Kolkata'", null, 5]) {
    assertError(
      await request('PUT', '/me/timezone', { token: user.token, body: { timezone } }),
      400,
    );
    const body = { email: newEmail(), password: PASSWORD, timezone };
    assertError(await request('POST', '/auth/signup', { body }), 400);
  }
  assert.equal((await user.me()).timezone, before.timezone);
});

test('Asia/Calcutta, the old name some phones report, is accepted', async () => {
  const user = await newUser('Asia/Calcutta');
  assert.equal((await user.me()).timezone, 'Asia/Calcutta');
  assert.equal((await user.setTimezone('Asia/Kolkata')).timezone, 'Asia/Kolkata');
  assert.equal((await user.setTimezone('Asia/Calcutta')).timezone, 'Asia/Calcutta');
});

test('a timezone sent with login is stored, and login without one keeps it', async () => {
  const user = await newUser('Asia/Kolkata');
  const login = (timezone) =>
    request('POST', '/auth/login', { body: { email: user.email, password: PASSWORD, timezone } });

  assertOk(await login('Europe/London'));
  assert.equal((await user.me()).timezone, 'Europe/London');
  assertOk(await login(undefined));
  assert.equal((await user.me()).timezone, 'Europe/London');
  assertError(await login('Mars/Olympus'), 400);
});
