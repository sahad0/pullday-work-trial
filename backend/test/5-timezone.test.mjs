import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { assertError, assertOk, connectToDatabase, newEmail, newUser, noonTimezone, PASSWORD, request } from './helpers.mjs';

const sql = connectToDatabase();
after(() => sql.end());

// Always 25 hours apart, so it is always at least one day earlier in Pago Pago.
const FAR_EAST = 'Pacific/Kiritimati';
const FAR_WEST = 'Pacific/Pago_Pago';

test('the day is the local day of the timezone', async () => {
  for (const timezone of [FAR_EAST, FAR_WEST, 'Asia/Kolkata', 'America/New_York']) {
    const user = await newUser(timezone);
    const me = await user.me();
    const localDay = new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(new Date(me.serverTime));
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

test('a streak survives a timezone change inside 48 hours', async () => {
  const user = await newUser();
  await user.finishToday();
  await user.moveDays(2);
  assert.equal((await user.me()).streak, 0, 'a day was skipped');

  const me = await user.setTimezone(noonTimezone(1));

  assert.equal(me.streak, 1, 'alive again before today is finished');
  assert.equal((await user.finishToday()).streak, 2);
});

test('the same two days without a timezone change start again at 1', async () => {
  const user = await newUser();
  await user.finishToday();
  await user.moveDays(2);

  assert.equal((await user.finishToday()).streak, 1);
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

test('a timezone change does not save a streak after 48 hours', async () => {
  const user = await newUser();
  await user.finishToday();
  await sql`update completions set received_at = now() - interval '49 hours' where user_id = ${user.userId}`;
  await user.moveDays(2);
  const me = await user.setTimezone(noonTimezone(1));

  assert.equal(me.streak, 0);
  assert.equal((await user.finishToday()).streak, 1);
});

test('a late finish inside a travel gap adds to the streak', async () => {
  const user = await newUser();
  await user.finishToday();
  await user.moveDays(1);
  const skipped = await user.daily();
  await user.moveDays(1);
  await user.setTimezone(noonTimezone(1));
  assert.equal((await user.finishToday()).streak, 2);

  assert.equal((await user.finish(skipped.day, skipped.cards)).streak, 3);
});

test('an unknown timezone name is refused', async () => {
  const user = await newUser();
  const before = await user.me();
  for (const timezone of ['Mars/Olympus', '', '+05:30', "Asia/Kolkata'", null, 5]) {
    assertError(await request('PUT', '/me/timezone', { token: user.token, body: { timezone } }), 400);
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
  const login = (timezone) => request('POST', '/auth/login', { body: { email: user.email, password: PASSWORD, timezone } });

  assertOk(await login('Europe/London'));
  assert.equal((await user.me()).timezone, 'Europe/London');
  assertOk(await login(undefined));
  assert.equal((await user.me()).timezone, 'Europe/London');
  assertError(await login('Mars/Olympus'), 400);
});
