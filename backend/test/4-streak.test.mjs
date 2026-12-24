import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newUser } from './helpers.mjs';

test('finishing day after day adds one each time', async () => {
  const user = await newUser();
  for (const expected of [1, 2, 3, 4]) {
    assert.equal((await user.finishToday()).streak, expected);
    await user.moveDays(1);
    assert.equal((await user.me()).streak, expected, 'still alive the next morning');
  }
  assert.equal((await user.me()).bestStreak, 4);
});

test('missing a day shows 0, and the next finish shows 1', async () => {
  const user = await newUser();
  await user.finishToday();
  await user.moveDays(1);
  await user.finishToday();
  await user.moveDays(2);

  const me = await user.me();
  assert.equal(me.streak, 0);
  assert.equal(me.bestStreak, 2);

  assert.equal((await user.finishToday()).streak, 1);
  assert.equal((await user.me()).bestStreak, 2);
});

test('moving the day forward then back shows the same streak as before', async () => {
  const user = await newUser();
  await user.finishToday();
  await user.moveDays(1);
  await user.finishToday();
  const before = await user.me();

  await user.moveDays(3);
  assert.equal((await user.me()).streak, 0);
  await user.moveDays(-3);

  const after = await user.me();
  assert.deepEqual({ ...after, serverTime: null }, { ...before, serverTime: null });
  assert.equal(after.streak, 2);
});

test('a late finish for yesterday repairs the streak for today', async () => {
  const user = await newUser();
  await user.finishToday();
  await user.moveDays(1);
  const missed = await user.daily();
  await user.moveDays(1);
  assert.equal((await user.finishToday()).streak, 1);

  const late = await user.finish(missed.day, missed.cards);

  assert.equal(late.streak, 3);
  const me = await user.me();
  assert.equal(me.streak, 3);
  assert.equal(me.bestStreak, 3);
});

test('two late finishes in the wrong order still repair the streak', async () => {
  const user = await newUser();
  const dayOne = await user.daily();
  await user.moveDays(1);
  const dayTwo = await user.daily();
  await user.moveDays(1);
  await user.finishToday();

  assert.equal((await user.finish(dayOne.day, dayOne.cards)).streak, 1);
  assert.equal((await user.finish(dayTwo.day, dayTwo.cards)).streak, 3);
});

test('a day that arrives late counts for its own day, and the days missed after it still break the streak', async () => {
  const user = await newUser();
  let last;
  for (let i = 1; i <= 5; i++) {
    last = await user.daily();
    await user.finish(last.day, last.cards);
    if (i < 5) await user.moveDays(1);
  }
  // Day 6 is played offline, after its cards were loaded. Days 7 and 8 are missed. It arrives on day 9.
  await user.moveDays(1);
  const late = await user.daily();
  await user.moveDays(3);
  assert.equal((await user.finish(late.day, late.cards)).streak, 0);

  const me = await user.me();
  assert.equal(me.streak, 0);
  assert.equal(me.bestStreak, 6);
  assert.equal(me.lastCompletedDay, late.day);
  assert.equal(me.todayCompleted, false);
  assert.equal((await user.finishToday()).streak, 1);
  assert.equal((await user.me()).bestStreak, 6);
});

test('a day that arrives 5 days late joins the days around it', async () => {
  const user = await newUser();
  await user.finishToday();
  await user.moveDays(1);
  const late = await user.daily();
  for (let i = 0; i < 5; i++) {
    await user.moveDays(1);
    await user.finishToday();
  }
  assert.equal((await user.me()).streak, 5);

  assert.equal((await user.finish(late.day, late.cards)).streak, 7);
  assert.equal((await user.me()).bestStreak, 7);
});

test('after moving back, the streak only counts days up to today', async () => {
  const user = await newUser();
  await user.finishToday();
  await user.moveDays(1);
  await user.finishToday();
  await user.moveDays(-1);

  assert.equal((await user.me()).streak, 1);
});

test('resetting today removes its card and its part of the streak', async () => {
  const user = await newUser();
  const first = await user.finishToday();
  await user.moveDays(1);
  await user.finishToday();

  const me = await user.post('/debug/reset-today');

  assert.equal(me.todayCompleted, false);
  assert.equal(me.streak, 1);
  assert.deepEqual((await user.collection()).cardIds, [first.reward.id]);
  assert.equal((await user.finishToday()).streak, 2, 'today can be finished again');
});

test('resetting a day in the middle breaks the streak after it', async () => {
  const user = await newUser();
  for (let i = 0; i < 3; i++) {
    await user.finishToday();
    if (i < 2) await user.moveDays(1);
  }
  await user.moveDays(-1);
  await user.post('/debug/reset-today');
  await user.moveDays(1);

  const me = await user.me();
  assert.equal(me.todayCompleted, true);
  assert.equal(me.streak, 1);
});

test('resetting the account clears days, cards and the moved day', async () => {
  const user = await newUser();
  await user.finishToday();
  await user.moveDays(1);
  await user.finishToday();

  const me = await user.post('/debug/reset-account');

  assert.equal(me.streak, 0);
  assert.equal(me.bestStreak, 0);
  assert.equal(me.lastCompletedDay, null);
  assert.equal(me.debugOffsetDays, 0);
  assert.deepEqual((await user.collection()).cardIds, []);
});
