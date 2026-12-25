import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { ALL_CARDS, assertError, finishRequest, newUser } from './helpers.mjs';

let user;
let day;
let cards;

before(async () => {
  user = await newUser();
  ({ day, cards } = await user.daily());
});

// Every finish in this file is refused, so nothing may be saved.
after(async () => {
  assert.equal((await user.me()).todayCompleted, false);
  assert.deepEqual((await user.collection()).cardIds, []);
});

test('wrong cards are refused', async () => {
  const other = ALL_CARDS.find(({ id }) => !cards.some((card) => card.id === id));
  const oneWrong = [...cards.slice(0, 7), other];
  assertError(await user.tryFinish(finishRequest(day, oneWrong)), 422, 'cards_mismatch');
});

test('a card id that does not exist is refused', async () => {
  assertError(
    await user.tryFinish(finishRequest(day, [...cards.slice(0, 7), 'nope'])),
    422,
    'cards_mismatch',
  );
});

test('cards in the wrong order are refused', async () => {
  const swapped = [cards[1], cards[0], ...cards.slice(2)];
  assertError(await user.tryFinish(finishRequest(day, swapped)), 422, 'cards_mismatch');
});

test('one card repeated is refused', async () => {
  const repeated = [cards[0], cards[0], ...cards.slice(2)];
  assertError(await user.tryFinish(finishRequest(day, repeated)), 422, 'cards_mismatch');
});

test('7 answers are refused', async () => {
  assertError(await user.tryFinish(finishRequest(day, cards.slice(0, 7))), 400, 'invalid_request');
});

test('9 answers are refused', async () => {
  assertError(
    await user.tryFinish(finishRequest(day, [...cards, cards[0]])),
    400,
    'invalid_request',
  );
});

test('an unknown rarity is refused', async () => {
  for (const guess of ['legendary', 'Rare', '', null, 1]) {
    const body = finishRequest(day, cards);
    body.answers[3].guess = guess;
    assertError(await user.tryFinish(body), 400, 'invalid_request');
  }
});

test('a missing or wrong field is refused', async () => {
  const badChanges = [
    { requestId: undefined },
    { requestId: '' },
    { requestId: 'x'.repeat(101) },
    { requestId: 5 },
    { day: undefined },
    { completedAt: undefined },
    { completedAt: 'yesterday' },
    { completedAt: 1700000000000 },
    { answers: undefined },
    { answers: [] },
    { answers: 'rare' },
    { answers: Array(8).fill(null) },
    { answers: Array(8).fill({}) },
  ];
  for (const change of badChanges) {
    assertError(await user.tryFinish(finishRequest(day, cards, change)), 400, 'invalid_request');
  }
});
