import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import {
  addDays,
  assertError,
  assertOk,
  connectToDatabase,
  deckFromSpec,
  finishRequest,
  newUser,
} from './helpers.mjs';

const sql = connectToDatabase();
after(() => sql.end());

const ids = (cards) => cards.map((card) => card.id);

// Tomorrow, with the cards the server would send then. No route gives them today.
const tomorrowOf = (user, day) => {
  const tomorrow = addDays(day, 1);
  return { day: tomorrow, cards: deckFromSpec(user.userId, tomorrow) };
};

test('GET /daily gives and notes only today', async () => {
  const user = await newUser();
  const daily = await user.daily();

  assert.equal(daily.day, (await user.me()).today);
  assert.equal(daily.next, undefined);
  const issues = await sql`select day::text from daily_issues where user_id = ${user.userId}`;
  assert.deepEqual(
    issues.map((issue) => issue.day),
    [daily.day],
  );
});

test('a day in the future is refused', async () => {
  const user = await newUser();
  const tomorrow = tomorrowOf(user, (await user.daily()).day);

  assertError(
    await user.tryFinish(finishRequest(tomorrow.day, tomorrow.cards)),
    422,
    'day_in_future',
  );
  assert.deepEqual((await user.collection()).cardIds, []);
});

test('a refused future day needs its own download before it can be finished', async () => {
  const user = await newUser();
  const tomorrow = tomorrowOf(user, (await user.daily()).day);
  const body = finishRequest(tomorrow.day, tomorrow.cards);
  assertError(await user.tryFinish(body), 422, 'day_in_future');
  await user.moveDays(1);
  assertError(await user.tryFinish(body), 422, 'not_issued');

  await user.daily();

  assert.equal(assertOk(await user.tryFinish(body)).streak, 1);
});

test('after midnight GET /daily gives the new day and other cards', async () => {
  const user = await newUser();
  const first = await user.daily();
  await user.finish(first.day, first.cards);
  await user.moveDays(1);

  const second = await user.daily();

  assert.equal(second.day, addDays(first.day, 1));
  assert.equal(second.completed, false);
  assert.equal(second.reward, null);
  assert.deepEqual(ids(second.cards), deckFromSpec(user.userId, second.day));
  assert.notDeepEqual(ids(second.cards), ids(first.cards));
  assert.equal((await user.finish(second.day, second.cards)).streak, 2);
});

for (const age of [1, 2, 5, 30]) {
  test(`a day ${age} day(s) old is accepted when its cards were downloaded`, async () => {
    const user = await newUser();
    const { day, cards } = await user.daily();
    await user.moveDays(age);

    const body = finishRequest(day, cards);
    const result = assertOk(await user.tryFinish(body));

    assert.equal(result.alreadyCompleted, false);
    // Yesterday keeps the streak alive. An older day does not.
    assert.equal(result.streak, age === 1 ? 1 : 0);
    const me = await user.me();
    assert.equal(me.lastCompletedDay, day);
    assert.equal(me.todayCompleted, false);
    assert.equal(me.bestStreak, 1);
    assert.equal((await user.daily()).completed, false);

    const again = assertOk(await user.tryFinish(body));
    assert.equal(again.alreadyCompleted, true);
    assert.deepEqual(again.reward, result.reward);
    const { items } = await user.collection();
    assert.deepEqual(
      items.map((item) => [item.cardId, item.acquiredDay]),
      [[result.reward.id, day]],
    );
  });
}

test('an old day whose cards were never downloaded is refused', async () => {
  const user = await newUser();
  const day = addDays((await user.daily()).day, -10);

  assertError(
    await user.tryFinish(finishRequest(day, deckFromSpec(user.userId, day))),
    422,
    'not_issued',
  );
});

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

  const response = await user.tryFinish(finishRequest(addDays(first.day, 1), first.cards));

  assertError(response, 422, 'deck_already_used');
  assert.equal((await user.collection()).cardIds.length, 1);
});

test('cards used after midnight cannot then finish the day they came from', async () => {
  const user = await newUser();
  const first = await user.daily();
  await user.moveDays(1);
  await user.finish(addDays(first.day, 1), first.cards);

  assertError(
    await user.tryFinish(finishRequest(first.day, first.cards)),
    422,
    'deck_already_used',
  );
});

test('cards from two days ago cannot finish today', async () => {
  const user = await newUser();
  const { day, cards } = await user.daily();
  await user.moveDays(2);

  assertError(await user.tryFinish(finishRequest(addDays(day, 2), cards)), 422, 'cards_mismatch');
});

test("yesterday's offline finish arrives today: it counts once for yesterday, and today is still open", async () => {
  const user = await newUser();
  const yesterday = await user.daily();
  const body = finishRequest(yesterday.day, yesterday.cards);
  await user.moveDays(1);
  // The app can ask for the new cards before or after it sends the old finish.
  const today = await user.daily();

  const [one, two] = (await Promise.all([user.tryFinish(body), user.tryFinish(body)])).map(
    assertOk,
  );
  assert.deepEqual([one.alreadyCompleted, two.alreadyCompleted].sort(), [false, true]);
  assert.deepEqual(one.reward, two.reward);

  assert.equal((await user.finish(today.day, today.cards)).streak, 2);
  const { items } = await user.collection();
  assert.deepEqual(
    items.map((item) => item.acquiredDay),
    [today.day, yesterday.day],
  );
});

test('moving the day forward and back gives the same day and cards, and it can still be finished', async () => {
  const user = await newUser();
  const before = await user.daily();
  await user.moveDays(1);
  assert.equal((await user.daily()).day, addDays(before.day, 1));
  await user.moveDays(-1);

  const back = await user.daily();
  assert.equal(back.day, before.day);
  assert.equal(back.completed, false);
  assert.equal(back.cards.length, 8);
  assert.deepEqual(ids(back.cards), ids(before.cards));

  const result = await user.finish(back.day, back.cards);
  assert.equal(result.alreadyCompleted, false);
  assert.equal(result.streak, 1);
  const { items } = await user.collection();
  assert.deepEqual(
    items.map((item) => [item.cardId, item.acquiredDay]),
    [[result.reward.id, before.day]],
  );
});

test('the day is refused when it is not a real date', async () => {
  const user = await newUser();
  const { cards } = await user.daily();
  for (const day of [
    '0000-01-01',
    '2026-02-30',
    '2026-13-01',
    '22-12-2026',
    '2026-12-22T00:00:00Z',
    '',
    null,
    20261222,
  ]) {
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
