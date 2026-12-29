// Checks every response against api/contract.ts, field by field.
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import {
  ALL_CARDS,
  assertOk,
  deckFromSpec,
  newEmail,
  newUser,
  noonTimezone,
  PASSWORD,
  request,
} from './helpers.mjs';

const isText = (value) => typeof value === 'string' && value.length > 0;
const isWhole = Number.isInteger;
const isBoolean = (value) => typeof value === 'boolean';
const isDay = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
const isTime = (value) =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.test(value);
const orNull = (check) => (value) => value === null || check(value);
const oneOf =
  (...allowed) =>
  (value) =>
    allowed.includes(value);
const listOf = (check) => (value) => Array.isArray(value) && value.every(check);

function assertShape(value, shape, name) {
  for (const [field, check] of Object.entries(shape)) {
    assert.ok(check(value[field]), `${name}.${field} is wrong: ${JSON.stringify(value[field])}`);
  }
}

const CATALOGUE_CARD = {
  id: isText,
  game: oneOf('pokemon', 'onepiece'),
  setName: isText,
  cardName: isText,
  cardNumber: orNull(isText),
  year: orNull(isWhole),
  variety: orNull(isText),
  grader: isText,
  certNumber: isText,
  grade: (value) => typeof value === 'number' && value >= 1 && value <= 10,
  rarity: oneOf('common', 'rare', 'holo'),
  priceCents: (value) => isWhole(value) && value > 0,
  population: isWhole,
  imageUrl: isText,
  // Added in SPEC.md.
  thumbUrl: orNull(isText),
  largeUrl: orNull(isText),
  placeholder: orNull(isText),
  imageOk: isBoolean,
};

function assertCard(card) {
  assertShape(card, CATALOGUE_CARD, 'card');
  assert.ok(isText(card.story), 'card.story is wrong');
  assert.ok(card.priceHistory.length > 0, 'card.priceHistory is empty');
  for (const point of card.priceHistory) {
    assert.deepEqual(Object.keys(point).sort(), ['date', 'priceCents']);
    assertShape(point, { date: isDay, priceCents: isWhole }, 'priceHistory');
  }
}

const ME = {
  userId: isText,
  email: isText,
  timezone: isText,
  streak: isWhole,
  lastCompletedDay: orNull(isDay),
  serverTime: isTime,
  // Added in SPEC.md.
  today: isDay,
  bestStreak: isWhole,
  todayCompleted: isBoolean,
  debugOffsetDays: isWhole,
  onboarded: isBoolean,
};

let user;
before(async () => {
  user = await newUser();
});

test('sign up and log in match Session', async () => {
  const body = { email: newEmail(), password: PASSWORD, timezone: noonTimezone() };
  const signUp = assertOk(await request('POST', '/auth/signup', { body }));
  const logIn = assertOk(await request('POST', '/auth/login', { body }));
  for (const session of [signUp, logIn])
    assertShape(session, { token: isText, userId: isText }, 'session');
  assert.equal(logIn.userId, signUp.userId);
  assert.notEqual(logIn.token, signUp.token);
});

test('/me matches Me, before and after a finish', async () => {
  const fresh = await newUser();
  const before = await fresh.me();
  assertShape(before, ME, 'me');
  assert.equal(before.lastCompletedDay, null);
  assert.equal(before.email, fresh.email);
  assert.equal(before.userId, fresh.userId);

  await fresh.finishToday();
  const after = await fresh.me();
  assertShape(after, ME, 'me');
  assert.equal(after.lastCompletedDay, after.today);
});

test('PUT /me/timezone and the developer routes match Me', async () => {
  assertShape(await user.setTimezone(noonTimezone()), ME, 'me');
  assertShape(await user.post('/debug/time', { deltaDays: 1 }), ME, 'me');
  assertShape(await user.post('/debug/reset-today'), ME, 'me');
  assertShape(await user.post('/debug/reset-account'), ME, 'me');
});

test('serverTime follows the moved day', async () => {
  const traveller = await newUser();
  await traveller.moveDays(1);
  const hoursAhead = (Date.parse((await traveller.me()).serverTime) - Date.now()) / 3_600_000;
  assert.ok(Math.abs(hoursAhead - 24) < 0.2, `${hoursAhead} hours ahead`);
});

test('/daily matches DailyChallenge with exactly 8 cards', async () => {
  const daily = await user.daily();
  assertShape(daily, { day: isDay, completed: isBoolean, serverTime: isTime }, 'daily');
  assert.equal(daily.cards.length, 8);
  daily.cards.forEach(assertCard);
  assert.deepEqual(
    daily.cards.map((card) => card.id),
    deckFromSpec(user.userId, daily.day),
    'the deck formula in SPEC.md',
  );
  assert.equal(daily.reward, null);
  assert.deepEqual(daily.config, {
    cardsPerDay: 8,
    rarities: ['common', 'rare', 'holo'],
    directions: { left: 'common', right: 'rare', up: 'holo' },
  });
  assert.deepEqual((await user.daily()).cards, daily.cards, 'the same cards every time');
});

test('/daily/complete matches CompleteResponse', async () => {
  const fresh = await newUser();
  for (const result of [await fresh.finishToday(), await fresh.finishToday()]) {
    assertShape(result, { streak: isWhole, alreadyCompleted: isBoolean }, 'result');
    assertCard(result.reward);
  }
});

test('/collection matches the contract', async () => {
  const fresh = await newUser();
  assert.deepEqual(await fresh.collection(), { cardIds: [], items: [] });
  await fresh.finishToday();
  const { cardIds, items } = await fresh.collection();
  assert.ok(listOf(isText)(cardIds));
  assert.deepEqual(
    items.map((item) => item.cardId),
    cardIds,
  );
  assertShape(items[0], { cardId: isText, acquiredDay: isDay }, 'item');
});

test('/cards and /cards/:id match Card', async () => {
  const { items, nextCursor } = await user.get('/cards?limit=100');
  items.forEach(assertCard);
  assert.ok(isText(nextCursor));

  // Only the page of one card also has these two. See 13-compare-card.test.mjs.
  const { compared, setCards, ...card } = await user.get(`/cards/${items[0].id}`);
  assertCard(card);
  assert.deepEqual(card, items[0]);
  assertShape(compared, { cards: isWhole, sameRarity: isWhole, moreCopies: isWhole }, 'compared');
  assert.ok(Array.isArray(setCards));
});

test('/catalogue has every card, equal to the source data, without story and price history', async () => {
  const { version, items } = await user.get('/catalogue');
  assert.ok(isText(version));
  assert.equal(items.length, 1993);

  const byId = new Map(items.map((card) => [card.id, card]));
  for (const { story, priceHistory, ...source } of ALL_CARDS) {
    const card = byId.get(source.id);
    assertShape(card, CATALOGUE_CARD, 'card');
    assert.ok(!('story' in card) && !('priceHistory' in card));
    const { thumbUrl, largeUrl, placeholder, imageOk, ...contractFields } = card;
    assert.deepEqual(contractFields, source);
  }
});

test('/health answers without a token', async () => {
  assert.deepEqual(assertOk(await request('GET', '/health')), { ok: true });
});
