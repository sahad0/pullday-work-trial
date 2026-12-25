// The parts of GET /cards made for the binder: view=tile, the filter and the three extra sorts.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { ALL_CARDS, assertError, connectToDatabase, newUser, request } from './helpers.mjs';

const TOTAL = ALL_CARDS.length;
const byName = new Intl.Collator('en');
const RARITY_ORDER = ['common', 'rare', 'holo'];
const title = (card) => card.cardName.replace(/^(FA|2Y)\//, '');

// 60 cards over 7 days, so every day has ties.
const OWNED = new Map(
  ALL_CARDS.filter((_, i) => i % 33 === 0)
    .slice(0, 60)
    .map((card, i) => [card.id, `2026-03-0${1 + (i % 7)}`]),
);
const dayOf = (card) => OWNED.get(card.id) ?? '';

const COMPARE = {
  title: (a, b) => byName.compare(title(a), title(b)),
  price: (a, b) => a.priceCents - b.priceCents,
  grade: (a, b) => a.grade - b.grade,
  rarity: (a, b) => RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity),
  acquired: (a, b) => (dayOf(a) === dayOf(b) ? 0 : dayOf(a) < dayOf(b) ? -1 : 1),
};
// What the app's sort screen asks for.
const BINDER_SORTS = [
  ['acquired', 'desc'],
  ['title', 'asc'],
  ['price', 'desc'],
  ['grade', 'desc'],
  ['rarity', 'desc'],
];

const sql = connectToDatabase();
let owner;
let empty;

before(async () => {
  [owner, empty] = await Promise.all([newUser(), newUser()]);
  // Winning 60 cards over HTTP would need 60 finished days.
  const rows = [...OWNED].map(([card_id, acquired_day]) => ({
    user_id: owner.userId,
    card_id,
    acquired_day,
    source: 'seed',
  }));
  await sql`insert into user_cards ${sql(rows)}`;
});
after(() => sql.end());

async function readPages(user, params) {
  const items = [];
  let cursor;
  let counts;
  do {
    const query = new URLSearchParams({
      view: 'tile',
      limit: '100',
      ...params,
      ...(cursor && { cursor }),
    });
    const page = await user.get(`/cards?${query}`);
    counts ??= page.counts;
    assert.deepEqual(page.counts, counts, 'the counts are the same on every page');
    items.push(...page.items);
    assert.ok(items.length <= TOTAL, 'a card was repeated');
    cursor = page.nextCursor;
  } while (cursor);
  return { items, counts };
}

function expectedCards({ q = '', filter = 'all', sort, order }) {
  const text = q.toLowerCase();
  const sign = order === 'asc' ? 1 : -1;
  return ALL_CARDS.filter((card) => filter === 'all' || OWNED.has(card.id) === (filter === 'owned'))
    .filter((card) =>
      [card.cardName, card.setName].some((name) => name.toLowerCase().includes(text)),
    )
    .sort((a, b) => sign * (COMPARE[sort](a, b) || (a.id < b.id ? -1 : 1)));
}

async function checkPages(params) {
  const { items, counts } = await readPages(owner, params);
  const expected = expectedCards(params);
  assert.deepEqual(
    items.map((card) => card.id),
    expected.map((card) => card.id),
  );
  assert.deepEqual(counts, { matching: expected.length, owned: OWNED.size, total: TOTAL });
  for (const card of items) assert.equal(card.owned, OWNED.has(card.id), `${card.id} owned`);
}

for (const [sort, order] of BINDER_SORTS) {
  test(`binder pages by ${sort} ${order} show every card once, in order`, () =>
    checkPages({ sort, order }));

  for (const filter of ['owned', 'missing']) {
    // 7 is small enough that pages end inside a tie.
    const limit = filter === 'owned' ? '7' : '100';
    test(`${filter} cards by ${sort} ${order} are complete`, () =>
      checkPages({ sort, order, filter, limit }));
  }

  test(`search, filter and ${sort} ${order} work together`, async () => {
    for (const filter of ['all', 'owned', 'missing']) {
      await checkPages({ q: 'Pokemon', filter, sort, order });
    }
  });
}

test('search ignores upper and lower case and treats wildcards as text', async () => {
  for (const q of ['PIKAchu', '%', '_']) await checkPages({ q, sort: 'title', order: 'asc' });
  const nothing = await readPages(owner, { q: 'no card has this name' });
  assert.deepEqual(nothing, {
    items: [],
    counts: { matching: 0, owned: OWNED.size, total: TOTAL },
  });
});

test('a tile has only the fields a tile shows', async () => {
  const { items } = await owner.get('/cards?view=tile&limit=20');
  for (const tile of items) {
    assert.deepEqual(Object.keys(tile).sort(), ['cardName', 'id', 'owned', 'rarity', 'thumbUrl']);
    const source = ALL_CARDS.find((card) => card.id === tile.id);
    assert.equal(tile.cardName, source.cardName);
    assert.equal(tile.rarity, source.rarity);
    assert.ok(tile.thumbUrl === null || tile.thumbUrl.endsWith(`/thumb/${tile.id}.webp`));
  }
});

test('without view=tile the response is as before, and the filter still works', async () => {
  const page = await owner.get('/cards?filter=owned&limit=100');
  assert.deepEqual(Object.keys(page), ['items', 'nextCursor']);
  assert.deepEqual(page.items.map((card) => card.id).sort(), [...OWNED.keys()].sort());
  assert.ok(page.items.every((card) => card.story && !('owned' in card)));
});

test('a user without cards sees everything as missing, and never the cards of another user', async () => {
  const all = await readPages(empty, { sort: 'acquired', order: 'desc' });
  assert.equal(new Set(all.items.map((card) => card.id)).size, TOTAL);
  assert.ok(all.items.every((card) => !card.owned));
  assert.deepEqual(all.counts, { matching: TOTAL, owned: 0, total: TOTAL });

  const spy = await readPages(empty, { filter: 'owned', userId: owner.userId });
  assert.deepEqual(spy, { items: [], counts: { matching: 0, owned: 0, total: TOTAL } });
});

test('a card won today is the first one by newest', async () => {
  const user = await newUser();
  const { reward } = await user.finishToday();
  const page = await user.get('/cards?view=tile&sort=acquired&order=desc&limit=1');
  assert.equal(page.items[0].id, reward.id);
  assert.equal(page.items[0].owned, true);
  assert.equal(page.counts.owned, 1);
});

test('unknown choices and broken cursors are refused, and the page size is limited', async () => {
  const { token } = owner;
  const bad = [
    'filter=mine',
    'filter=',
    'view=small',
    'sort=story',
    'order=up',
    'limit=0',
    `q=${'a'.repeat(101)}`,
    'cursor=garbage',
    `sort=acquired&cursor=${Buffer.from('{"sortValue":"x","id":"c_0001"}').toString('base64url')}`,
  ];
  for (const query of bad) {
    assertError(
      await request('GET', `/cards?${query}&view=tile`, { token }),
      400,
      'invalid_request',
    );
  }
  assert.equal((await owner.get('/cards?view=tile&limit=5000')).items.length, 100);
  assert.equal((await owner.get('/cards?view=tile')).items.length, 50);
});

test('the binder needs a signed-in user', async () => {
  assertError(await request('GET', '/cards?view=tile&filter=owned'), 401, 'unauthorized');
});
