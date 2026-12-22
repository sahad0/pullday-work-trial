// Calls every route once and checks the answer. Needs DEBUG_TOOLS=1 on the server.
// Run with: npm run smoke -- <base url>   (default: the local server)
// Each run signs up one throwaway user.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const baseUrl = process.argv[2] ?? 'http://localhost:8787';
const cardsFile = new URL('../../data/cards.json', import.meta.url);
const sourceCards = JSON.parse(await readFile(cardsFile, 'utf8'));
let token = '';
let failed = 0;

async function call(method, path, body, expectedStatus = 200) {
  const response = await fetch(baseUrl + path, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: body && JSON.stringify(body),
  });
  const json = await response.json();
  assert.equal(response.status, expectedStatus, `${method} ${path}: ${JSON.stringify(json)}`);
  return json;
}

async function check(name, run) {
  try {
    const note = await run();
    console.log(`pass  ${name}${note ? `  (${note})` : ''}`);
  } catch (error) {
    failed += 1;
    console.log(`FAIL  ${name}\n      ${error.message}`);
  }
}

function finishRequest(day, cards) {
  return {
    day,
    requestId: crypto.randomUUID(),
    completedAt: new Date().toISOString(),
    answers: cards.map((card) => ({ cardId: card.id, guess: 'common' })),
  };
}

const user = {
  email: `smoke-${Date.now()}@pullday.test`,
  password: 'smoke-password',
  timezone: 'Asia/Calcutta',
};

await check('GET /health', async () => {
  assert.deepEqual(await call('GET', '/health'), { ok: true });
});

await check('no token is refused', async () => {
  await call('GET', '/me', undefined, 401);
});

await check('POST /auth/signup', async () => {
  await call('POST', '/auth/signup', user);
  await call('POST', '/auth/signup', user, 409);
});

await check('POST /auth/login', async () => {
  await call('POST', '/auth/login', { ...user, password: 'wrong-password' }, 401);
  token = (await call('POST', '/auth/login', user)).token;
});

await check('GET /me', async () => {
  const me = await call('GET', '/me');
  assert.equal(me.email, user.email);
  assert.equal(me.streak, 0);
  assert.equal(me.lastCompletedDay, null);
});

await check('PUT /me/timezone', async () => {
  const me = await call('PUT', '/me/timezone', { timezone: 'Europe/London' });
  assert.equal(me.timezone, 'Europe/London');
  await call('PUT', '/me/timezone', { timezone: 'Mars/Base' }, 400);
});

await check('GET /cards search', async () => {
  const { items } = await call('GET', '/cards?q=PiKaChU&limit=100');
  assert.ok(items.length > 0);
  const text = (card) => `${card.cardName} ${card.setName}`.toLowerCase();
  assert.ok(items.every((card) => text(card).includes('pikachu')));
});

const sortFields = { name: 'cardName', price: 'priceCents', grade: 'grade', year: 'year' };
for (const [sort, field] of Object.entries(sortFields)) {
  for (const order of ['asc', 'desc']) {
    await check(`GET /cards sort=${sort} order=${order}, all pages`, async () => {
      const cards = [];
      let cursor = '';
      do {
        const page = await call('GET', `/cards?sort=${sort}&order=${order}&limit=100&cursor=${cursor}`);
        cards.push(...page.items);
        cursor = page.nextCursor;
      } while (cursor);

      assert.equal(cards.length, sourceCards.length);
      assert.equal(new Set(cards.map((card) => card.id)).size, sourceCards.length);
      if (sort !== 'name') {
        // Names follow the database's alphabet, which JavaScript does not reproduce exactly.
        const values = cards.map((card) => card[field]);
        const sorted = values.toSorted((a, b) => (order === 'asc' ? a - b : b - a));
        assert.deepEqual(values, sorted);
      }
      return `${cards.length} cards`;
    });
  }
}

await check('GET /cards/:id', async () => {
  const { thumbUrl, largeUrl, placeholder, imageOk, ...card } = await call('GET', '/cards/c_0003');
  assert.deepEqual(card, sourceCards.find((source) => source.id === 'c_0003'));
  assert.ok([thumbUrl, largeUrl, placeholder].every((value) => value !== undefined));
  assert.equal(typeof imageOk, 'boolean');
  await call('GET', '/cards/c_9999', undefined, 404);
});

await check('GET /catalogue', async () => {
  const { items, version } = await call('GET', '/catalogue');
  assert.equal(items.length, sourceCards.length);
  assert.equal(typeof version, 'string');
  assert.ok(items.every((card) => !('story' in card) && !('priceHistory' in card)));
});

let daily;
await check('GET /daily', async () => {
  daily = await call('GET', '/daily');
  assert.equal(daily.cards.length, 8);
  assert.equal(daily.next.cards.length, 8);
  assert.equal(daily.completed, false);
  assert.deepEqual((await call('GET', '/daily')).cards, daily.cards);
});

await check('POST /daily/complete, then a retry, then a second request', async () => {
  const request = finishRequest(daily.day, daily.cards);
  const first = await call('POST', '/daily/complete', request);
  assert.equal(first.alreadyCompleted, false);
  assert.equal(first.streak, 1);

  const retry = await call('POST', '/daily/complete', request);
  assert.deepEqual(retry, { ...first, alreadyCompleted: true });

  const second = await call('POST', '/daily/complete', finishRequest(daily.day, daily.cards));
  assert.deepEqual(second, { ...first, alreadyCompleted: true });

  assert.deepEqual((await call('GET', '/daily')).reward, first.reward);
});

await check('GET /collection', async () => {
  const { cardIds, items } = await call('GET', '/collection');
  assert.equal(cardIds.length, 1);
  assert.deepEqual(items, [{ cardId: cardIds[0], acquiredDay: daily.day }]);
});

await check('POST /debug/time', async () => {
  const forward = await call('POST', '/debug/time', { deltaDays: 1 });
  assert.equal(forward.today, daily.next.day);
  assert.equal(forward.todayCompleted, false);
  const back = await call('POST', '/debug/time', { deltaDays: -1 });
  assert.equal(back.today, daily.day);
  assert.equal(back.todayCompleted, true);
});

await check('POST /debug/reset-today', async () => {
  const me = await call('POST', '/debug/reset-today');
  assert.equal(me.todayCompleted, false);
  assert.equal((await call('GET', '/collection')).cardIds.length, 0);
});

await check('POST /debug/reset-account', async () => {
  await call('POST', '/daily/complete', finishRequest(daily.day, daily.cards));
  const me = await call('POST', '/debug/reset-account');
  assert.equal(me.streak, 0);
  assert.equal(me.bestStreak, 0);
  assert.equal((await call('GET', '/collection')).cardIds.length, 0);
});

await check('POST /auth/logout', async () => {
  await call('POST', '/auth/logout');
  await call('GET', '/me', undefined, 401);
});

const seedStates = [
  { kind: 'new', streak: 0, best: 0, completed: false, cards: 0 },
  { kind: 'today', streak: 12, best: 12, completed: false, cards: 12 },
  { kind: 'done', streak: 30, best: 30, completed: true, cards: 30 },
  { kind: 'missed', streak: 0, best: 40, completed: false, cards: 40 },
  { kind: 'collector', streak: 0, best: 0, completed: false, cards: 300 },
];
for (const timezone of ['Asia/Kolkata', 'America/Los_Angeles', 'Pacific/Auckland']) {
  for (const { kind, ...expected } of seedStates) {
    await check(`seed account ${kind} in ${timezone}`, async () => {
      const login = { email: `${kind}@pullday.test`, password: 'pullday123', timezone };
      token = (await call('POST', '/auth/login', login)).token;
      const me = await call('GET', '/me');
      const { completed } = await call('GET', '/daily');
      const { cardIds } = await call('GET', '/collection');
      const actual = { streak: me.streak, best: me.bestStreak, completed, cards: cardIds.length };
      assert.deepEqual(actual, expected);
      return `streak ${me.streak}, best ${me.bestStreak}, last ${me.lastCompletedDay}, today ${me.today}, done ${completed}, ${cardIds.length} cards`;
    });
  }
}

console.log(failed ? `${failed} failed` : 'all passed');
process.exitCode = failed ? 1 : 0;
