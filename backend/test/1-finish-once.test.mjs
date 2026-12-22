import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, assertError, assertOk, finishRequest, newUser } from './helpers.mjs';

test('the same finish sent twice returns the same card and adds none', async () => {
  const user = await newUser();
  const { day, cards } = await user.daily();
  const body = finishRequest(day, cards);

  const first = assertOk(await user.tryFinish(body));
  const second = assertOk(await user.tryFinish(body));

  assert.equal(first.alreadyCompleted, false);
  assert.equal(second.alreadyCompleted, true);
  assert.deepEqual(second.reward, first.reward);
  assert.equal(second.streak, 1);
  assert.deepEqual((await user.collection()).cardIds, [first.reward.id]);
});

test('ten finishes for one day sent at the same moment leave one finished day and one card', async () => {
  const user = await newUser();
  const { day, cards } = await user.daily();

  const responses = await Promise.all(
    Array.from({ length: 10 }, () => user.tryFinish(finishRequest(day, cards))),
  );
  const results = responses.map(assertOk);

  assert.equal(results.filter((result) => !result.alreadyCompleted).length, 1);
  assert.equal(new Set(results.map((result) => result.reward.id)).size, 1);
  assert.ok(results.every((result) => result.streak === 1));
  assert.deepEqual((await user.collection()).cardIds, [results[0].reward.id]);
});

test('ten copies of one finish sent at the same moment count once', async () => {
  const user = await newUser();
  const { day, cards } = await user.daily();
  const body = finishRequest(day, cards);

  const results = (await Promise.all(Array.from({ length: 10 }, () => user.tryFinish(body)))).map(assertOk);

  assert.equal(results.filter((result) => !result.alreadyCompleted).length, 1);
  assert.equal((await user.collection()).cardIds.length, 1);
});

test('a finish with a new request ID for a finished day returns the first result', async () => {
  const user = await newUser();
  const { day, cards } = await user.daily();
  const first = await user.finish(day, cards);

  const second = await user.finish(day, cards);

  assert.equal(second.alreadyCompleted, true);
  assert.deepEqual(second.reward, first.reward);
  assert.equal((await user.collection()).cardIds.length, 1);
});

test('a request ID reused for a different day is refused', async () => {
  const user = await newUser();
  const { day, cards, next } = await user.daily();
  const body = finishRequest(day, cards);
  assertOk(await user.tryFinish(body));
  await user.moveDays(1);

  const response = await user.tryFinish(finishRequest(next.day, next.cards, { requestId: body.requestId }));

  assertError(response, 409, 'request_id_reused');
  assert.equal((await user.me()).todayCompleted, false);
});

test('a retry that arrives many days late still returns the first result', async () => {
  const user = await newUser();
  const { day, cards } = await user.daily();
  const body = finishRequest(day, cards);
  const first = assertOk(await user.tryFinish(body));
  await user.moveDays(4);

  const retry = assertOk(await user.tryFinish(body));

  assert.equal(retry.alreadyCompleted, true);
  assert.equal(retry.reward.id, first.reward.id);
  assert.equal(retry.streak, 0, 'the current streak, which has ended');
});

test('two users can use the same request ID', async () => {
  const [a, b] = await Promise.all([newUser(), newUser()]);
  const [dailyA, dailyB] = await Promise.all([a.daily(), b.daily()]);
  const requestId = `shared-${a.userId}`;

  const first = assertOk(await a.tryFinish(finishRequest(dailyA.day, dailyA.cards, { requestId })));
  const second = assertOk(await b.tryFinish(finishRequest(dailyB.day, dailyB.cards, { requestId })));

  assert.equal(first.alreadyCompleted, false);
  assert.equal(second.alreadyCompleted, false);
});

test('GET /daily shows the finished day and its reward', async () => {
  const user = await newUser();
  const before = await user.daily();
  assert.equal(before.completed, false);
  assert.equal(before.reward, null);

  const { reward } = await user.finish(before.day, before.cards);

  const after = await user.daily();
  assert.equal(after.completed, true);
  assert.deepEqual(after.reward, reward);
  assert.deepEqual(after.cards, before.cards);
  assert.equal(after.next.day, addDays(after.day, 1));
});
