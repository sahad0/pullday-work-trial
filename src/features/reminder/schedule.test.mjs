// yarn test. Plain Node (22.18 or newer) reads the TypeScript files itself.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// Node does not know the "@/" of tsconfig.json.
const src = new URL('../../', import.meta.url);
registerHooks({
  resolve: (name, context, next) =>
    next(name.startsWith('@/') ? new URL(`${name.slice(2)}.ts`, src).href : name, context),
});
const { getProgress, nextReminders, reminderText } = await import('./schedule.ts');
const { formatTime, fromClock, isTime, toClock } = await import('./time.ts');

const INDIA = 'Asia/Kolkata';
const NEW_YORK = 'America/New_York';

// The planned reminders as local time, with "streak" where the text may name it.
function plan(now, { time = '20:00', done = false, zone = INDIA } = {}) {
  return nextReminders(new Date(now), time, done, zone).map(({ at, keepsStreak }) => {
    const local = at.toLocaleString('sv-SE', { timeZone: zone }).slice(5, 16);
    return keepsStreak ? `${local} streak` : local;
  });
}

test('before the time, not finished: from today', () =>
  assert.deepEqual(plan('2026-12-24T10:00+05:30'), [
    '12-24 20:00 streak',
    '12-25 20:00',
    '12-26 20:00',
  ]));

test('before the time, finished: from tomorrow', () =>
  assert.deepEqual(plan('2026-12-24T10:00+05:30', { done: true }), [
    '12-25 20:00 streak',
    '12-26 20:00',
    '12-27 20:00',
  ]));

test('after the time, not finished: from tomorrow, and the streak is lost by then', () =>
  assert.deepEqual(plan('2026-12-24T20:01+05:30'), ['12-25 20:00', '12-26 20:00', '12-27 20:00']));

test('after the time, finished: from tomorrow', () =>
  assert.deepEqual(plan('2026-12-24T20:01+05:30', { done: true }), [
    '12-25 20:00 streak',
    '12-26 20:00',
    '12-27 20:00',
  ]));

test('one second before the time is still today, the time itself is not', () => {
  assert.equal(plan('2026-12-24T19:59:59+05:30')[0], '12-24 20:00 streak');
  assert.equal(plan('2026-12-24T20:00:00+05:30')[0], '12-25 20:00');
});

test('a new day, and a new year', () => {
  assert.equal(plan('2026-12-25T00:01+05:30')[0], '12-25 20:00 streak');
  assert.deepEqual(plan('2026-12-31T21:00+05:30', { done: true }), [
    '01-01 20:00 streak',
    '01-02 20:00',
    '01-03 20:00',
  ]);
});

test('another time', () => {
  assert.equal(plan('2026-12-24T19:00+05:30', { time: '18:00' })[0], '12-25 18:00');
  assert.equal(plan('2026-12-24T19:00+05:30', { time: '21:00' })[0], '12-24 21:00 streak');
});

test('another timezone: the same moment, the local time of the new place', () => {
  const first = (timeZone) =>
    nextReminders(new Date('2026-12-24T13:00Z'), '20:00', false, timeZone)[0].at.toISOString();
  assert.equal(first(INDIA), '2026-12-24T14:30:00.000Z');
  assert.equal(first('America/Los_Angeles'), '2026-12-25T04:00:00.000Z');
  assert.equal(first('Asia/Tokyo'), '2026-12-25T11:00:00.000Z');
});

test('three reminders across a change of the clocks: all at 20:00 local', () => {
  const at = (now) =>
    nextReminders(new Date(now), '20:00', false, NEW_YORK).map((reminder) =>
      reminder.at.toISOString(),
    );
  // Summer time starts on March 14.
  assert.deepEqual(at('2027-03-13T12:00Z'), [
    '2027-03-14T01:00:00.000Z',
    '2027-03-15T00:00:00.000Z',
    '2027-03-16T00:00:00.000Z',
  ]);
  // It ends on November 7.
  assert.deepEqual(at('2027-11-06T12:00Z'), [
    '2027-11-07T00:00:00.000Z',
    '2027-11-08T01:00:00.000Z',
    '2027-11-09T01:00:00.000Z',
  ]);
});

const user = { today: '2026-12-24', lastCompletedDay: '2026-12-23', streak: 12 };

test('progress: not finished today', () =>
  assert.deepEqual(getProgress('2026-12-24', user, []), {
    day: '2026-12-24',
    todayDone: false,
    streak: 12,
  }));

test('progress: finished today', () =>
  assert.deepEqual(
    getProgress('2026-12-24', { ...user, lastCompletedDay: '2026-12-24', streak: 13 }, []),
    {
      day: '2026-12-24',
      todayDone: true,
      streak: 13,
    },
  ));

test('progress: a new user', () =>
  assert.deepEqual(getProgress('2026-12-24', { ...user, lastCompletedDay: null, streak: 0 }, []), {
    day: '2026-12-24',
    todayDone: false,
    streak: 0,
  }));

test('progress: an unsent finish of today counts, and the new streak is not known', () => {
  const unsent = [{ day: '2026-12-24', deckDay: '2026-12-24' }];
  assert.deepEqual(getProgress('2026-12-24', user, unsent), {
    day: '2026-12-24',
    todayDone: true,
    streak: 0,
  });
  // Started before midnight and finished after it: both days are played.
  const late = [{ day: '2026-12-25', deckDay: '2026-12-24' }];
  assert.equal(getProgress('2026-12-25', user, late).todayDone, true);
  // Yesterday's finish does not finish today.
  assert.deepEqual(getProgress('2026-12-25', user, unsent), {
    day: '2026-12-25',
    todayDone: false,
    streak: 0,
  });
});

test('progress: after a missed day the old saved streak is not used', () =>
  assert.deepEqual(getProgress('2026-12-25', user, []), {
    day: '2026-12-25',
    todayDone: false,
    streak: 0,
  }));

test('progress: the day of the server is ahead of the phone', () => {
  const ahead = { today: '2026-12-25', lastCompletedDay: '2026-12-24', streak: 13 };
  assert.deepEqual(getProgress('2026-12-24', ahead, []), {
    day: '2026-12-25',
    todayDone: false,
    streak: 13,
  });
  const done = { ...ahead, lastCompletedDay: '2026-12-25', streak: 14 };
  assert.deepEqual(getProgress('2026-12-24', done, []), {
    day: '2026-12-25',
    todayDone: true,
    streak: 14,
  });
});

// The day comes from the clock of the server, and the notification from the clock of the phone. When the app is
// opened again after both passed midnight, everything is planned again.
test('the phone and the server are on different sides of midnight', () => {
  // The phone is behind: its 24th is over at 20:00 anyway, so the 25th is next. Only the streak is not named.
  const behind = getProgress(
    '2026-12-25',
    { ...user, lastCompletedDay: '2026-12-24', streak: 13 },
    [],
  );
  assert.equal(behind.todayDone, false);
  assert.equal(plan('2026-12-24T23:59+05:30', { done: behind.todayDone })[0], '12-25 20:00');
  // The phone is ahead: the finished 24th counts as the phone's 25th, so that one is left out until then.
  const ahead = getProgress(
    '2026-12-24',
    { ...user, lastCompletedDay: '2026-12-24', streak: 13 },
    [],
  );
  assert.equal(ahead.todayDone, true);
  assert.equal(plan('2026-12-25T00:01+05:30', { done: ahead.todayDone })[0], '12-26 20:00 streak');
});

test('the text names the streak only when there is one', () => {
  assert.equal(reminderText(8, 12).body, '8 cards today. Keep your 12-day streak.');
  assert.equal(reminderText(8, 12345).body, '8 cards today. Keep your 12,345-day streak.');
  assert.equal(reminderText(8, 0).body, '8 cards today.');
});

test('midnight, noon and just before midnight', () => {
  const now = '2026-12-24T11:58+05:30';
  // 12:00 AM of today is already over, so the next one starts tomorrow. By then today is missed.
  assert.deepEqual(plan(now, { time: '00:00' }), ['12-25 00:00', '12-26 00:00', '12-27 00:00']);
  assert.deepEqual(plan(now, { time: '12:00' }), [
    '12-24 12:00 streak',
    '12-25 12:00',
    '12-26 12:00',
  ]);
  assert.deepEqual(plan(now, { time: '23:55' }), ['12-24 23:55', '12-25 23:55', '12-26 23:55']);
});

test('from 11 PM the streak is not named, because the reminder can come after midnight', () => {
  const now = '2026-12-24T10:00+05:30';
  assert.equal(plan(now, { time: '22:55' })[0], '12-24 22:55 streak');
  assert.equal(plan(now, { time: '23:00' })[0], '12-24 23:00');
  assert.equal(plan(now, { time: '22:55', done: true })[0], '12-25 22:55 streak');
  assert.equal(plan(now, { time: '23:00', done: true })[0], '12-25 23:00');
});

test('a time that has already passed today starts tomorrow', () => {
  assert.equal(plan('2026-12-24T07:06+05:30', { time: '07:05' })[0], '12-25 07:05');
  assert.equal(plan('2026-12-24T23:56+05:30', { time: '23:55' })[0], '12-25 23:55');
});

test('the 12-hour clock', () => {
  const times = {
    '00:00': '12:00 AM',
    '08:00': '8:00 AM',
    '12:00': '12:00 PM',
    '20:05': '8:05 PM',
    '23:55': '11:55 PM',
  };
  for (const [time, text] of Object.entries(times)) assert.equal(formatTime(time), text);
  assert.deepEqual(toClock('00:30'), { hour: 12, minute: 30, period: 'AM' });
});

test('every time comes back the same from the 12-hour clock', () => {
  for (let minutes = 0; minutes < 24 * 60; minutes++) {
    const time = new Date(minutes * 60_000).toISOString().slice(11, 16);
    assert.equal(fromClock(toClock(time)), time);
  }
});

test('a saved time that is not a time is seen', () => {
  assert.ok(['08:00', '20:00', '00:00', '23:55'].every(isTime)); // the first two are from the old version
  assert.ok(![undefined, '', '8:00', '24:00', '12:60', '8:00 PM'].some(isTime));
});
