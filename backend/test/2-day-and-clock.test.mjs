import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, assertError, assertOk, deckFromSpec, finishRequest, newUser } from './helpers.mjs';

const ids = (cards) => cards.map((card) => card.id);

test('a day in the future is refused', async () => {
  const user = await newUser();
  const { next } = await user.daily();

  assertError(await user.tryFinish(finishRequest(next.day, next.cards)), 422, 'day_in_future');
});

test('a day more than 2 days old is refused', async () => {
  const user = await newUser();
  const { day, cards } = await user.daily();
  await user.moveDays(3);

  assertError(await user.tryFinish(finishRequest(day, cards)), 422, 'day_too_old');
});

for (const age of [1, 2]) {
  test(`a day ${age} day(s) old is accepted when its cards were downloaded`, async () => {
    const user = await newUser();
    const { day, cards } = await user.daily();
    await user.moveDays(age);

    const result = await user.finish(day, cards);

    assert.equal(result.alreadyCompleted, false);
    // Yesterday keeps the streak alive. The day before yesterday does not.
    assert.equal(result.streak, age === 1 ? 1 : 0);
    const me = await user.me();
    assert.equal(me.lastCompletedDay, day);
    assert.equal(me.todayCompleted, false);
  });
}

test('a day whose cards were never downloaded is refused', async () => {
  const user = await newUser();
  const { today } = await user.me();
  const cards = deckFromSpec(user.userId, today);

  assertError(await user.tryFinish(finishRequest(today, cards)), 422, 'not_issued');

  // The same cards are accepted after a download, so the refusal was about the download.
  assert.deepEqual(ids((await user.daily()).cards), cards);
  await user.finish(today, cards);
});

test("yesterday's cards finished today count for today (11:55 pm start, 12:03 am finish)", async () => {
  const user = await newUser();
  const yesterday = await user.daily();
  await user.moveDays(1);
  const today = addDays(yesterday.day, 1);

  const result = await user.finish(today, yesterday.cards);

  assert.equal(result.alreadyCompleted, false);
  assert.equal(result.streak, 1);
  const me = await user.me();
  assert.equal(me.lastCompletedDay, today);
  assert.equal(me.todayCompleted, true);
});

test('the same set of cards cannot be used to finish two days', async () => {
  const user = await newUser();
  const first = await user.daily();
  await user.finish(first.day, first.cards);
  await user.moveDays(1);

  const response = await user.tryFinish(finishRequest(first.next.day, first.cards));

  assertError(response, 422, 'deck_already_used');
  assert.equal((await user.collection()).cardIds.length, 1);
});

test('cards used after midnight cannot then finish the day they came from', async () => {
  const user = await newUser();
  const first = await user.daily();
  await user.moveDays(1);
  await user.finish(first.next.day, first.cards);

  assertError(await user.tryFinish(finishRequest(first.day, first.cards)), 422, 'deck_already_used');
});

test("cards from two days ago cannot finish today", async () => {
  const user = await newUser();
  const { day, cards } = await user.daily();
  await user.moveDays(2);

  assertError(await user.tryFinish(finishRequest(addDays(day, 2), cards)), 422, 'cards_mismatch');
});

test("tomorrow's cards, downloaded today, finish tomorrow without another download", async () => {
  const user = await newUser();
  const { next } = await user.daily();
  await user.moveDays(1);

  assert.equal((await user.finish(next.day, next.cards)).alreadyCompleted, false);
  assert.deepEqual((await user.daily()).cards, next.cards);
});

test('the day is refused when it is not a real date', async () => {
  const user = await newUser();
  const { cards } = await user.daily();
  for (const day of ['2026-02-30', '2026-13-01', '22-12-2026', '2026-12-22T00:00:00Z', '', null, 20261222]) {
    assertError(await user.tryFinish(finishRequest(day, cards)), 400, 'invalid_request');
  }
});

test('the phone clock (completedAt) does not decide the day', async () => {
  const user = await newUser();
  const { day, cards } = await user.daily();
  const body = finishRequest(day, cards, { completedAt: '2001-01-01T00:00:00.000Z' });

  assertOk(await user.tryFinish(body));

  assert.equal((await user.me()).lastCompletedDay, day);
});
