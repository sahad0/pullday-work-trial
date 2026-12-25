import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { ALL_CARDS, newUser } from './helpers.mjs';

const byName = new Intl.Collator('en');
const COMPARE = {
  name: (a, b) => byName.compare(a.cardName, b.cardName),
  price: (a, b) => a.priceCents - b.priceCents,
  grade: (a, b) => a.grade - b.grade,
  year: (a, b) => a.year - b.year,
};
const compareIds = (a, b) => (a.id < b.id ? -1 : 1);

let user;
before(async () => {
  user = await newUser();
});

async function readAllPages(sort, order, limit) {
  const cards = [];
  let cursor = null;
  do {
    const next = cursor ? `&cursor=${encodeURIComponent(cursor)}` : '';
    const page = await user.get(`/cards?sort=${sort}&order=${order}&limit=${limit}${next}`);
    assert.ok(page.items.length > 0 && page.items.length <= limit);
    if (page.nextCursor) assert.equal(page.items.length, limit, 'only the last page can be short');
    cards.push(...page.items);
    assert.ok(cards.length <= ALL_CARDS.length, 'a card was repeated');
    cursor = page.nextCursor;
  } while (cursor);
  return cards;
}

async function checkAllPages(sort, order, limit) {
  const cards = await readAllPages(sort, order, limit);
  const sign = order === 'asc' ? 1 : -1;
  const expected = [...ALL_CARDS].sort((a, b) => sign * (COMPARE[sort](a, b) || compareIds(a, b)));

  assert.equal(new Set(cards.map((card) => card.id)).size, 1993, 'every card appears once');
  assert.deepEqual(
    cards.map((card) => card.id),
    expected.map((card) => card.id),
  );
}

for (const sort of Object.keys(COMPARE)) {
  for (const order of ['asc', 'desc']) {
    test(`paging by ${sort} ${order} shows all 1,993 cards once, in order, ties included`, () =>
      checkAllPages(sort, order, 100));
  }
}

// Grade has only 11 different values, so nearly every page ends inside a tie.
for (const order of ['asc', 'desc']) {
  test(`paging by grade ${order} with a small limit misses and repeats nothing`, () =>
    checkAllPages('grade', order, 13));
}

test('name and ascending are the defaults', async () => {
  const plain = await user.get('/cards?limit=20');
  assert.deepEqual(plain, await user.get('/cards?limit=20&sort=name&order=asc'));
});
