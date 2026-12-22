import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  ALL_CARDS, assertError, assertOk, connectToDatabase, finishRequest, logIn, newEmail, newUser,
  noonTimezone, PASSWORD, request, SUPABASE_URL,
} from './helpers.mjs';

const sql = connectToDatabase();
after(() => sql.end());

const PRIVATE_ROUTES = [
  ['GET', '/me'],
  ['PUT', '/me/timezone'],
  ['GET', '/cards'],
  ['GET', '/cards/c_0001'],
  ['GET', '/catalogue'],
  ['GET', '/collection'],
  ['GET', '/daily'],
  ['POST', '/daily/complete'],
  ['POST', '/auth/logout'],
  ['POST', '/debug/time'],
  ['POST', '/debug/reset-today'],
  ['POST', '/debug/reset-account'],
];

async function assertAllRefused(options) {
  for (const [method, path] of PRIVATE_ROUTES) {
    const body = method === 'GET' ? undefined : {};
    assertError(await request(method, path, { ...options, body }), 401);
  }
}

// ---------- who is asking ----------

test('no token is refused', () => assertAllRefused({}));

test('a wrong token is refused', () => assertAllRefused({ token: 'not-a-real-token' }));

test('a logged-out token is refused', async () => {
  const user = await newUser();
  await user.post('/auth/logout');
  await assertAllRefused({ token: user.token });
});

test('a token that ran out is refused', async () => {
  const user = await newUser();
  await sql`update sessions set expires_at = now() - interval '1 second' where user_id = ${user.userId}`;
  assertError(await request('GET', '/me', { token: user.token }), 401);
});

test('a real token without the word Bearer is refused', async () => {
  const user = await newUser();
  for (const Authorization of [user.token, `Basic ${user.token}`]) {
    assertError(await request('GET', '/me', { headers: { Authorization } }), 401);
  }
});

test('logging out ends only that session', async () => {
  const phone = await newUser();
  const tablet = await logIn(phone.email, PASSWORD);
  await phone.post('/auth/logout');
  assert.equal((await tablet.me()).userId, phone.userId);
});

test('one user cannot read or finish for another user', async () => {
  const [a, b] = await Promise.all([newUser(), newUser()]);
  const [dailyA, dailyB] = await Promise.all([a.daily(), b.daily()]);
  assert.notDeepEqual(dailyA.cards, dailyB.cards);

  // A sends B's cards, and names B in every place a server might look.
  const stolen = finishRequest(dailyB.day, dailyB.cards, { userId: b.userId });
  assertError(await a.tryFinish(stolen), 422, 'cards_mismatch');
  assert.equal((await a.get(`/me?userId=${b.userId}`)).userId, a.userId);

  const own = finishRequest(dailyA.day, dailyA.cards, { userId: b.userId });
  const { reward } = assertOk(await a.tryFinish(own));
  assert.deepEqual((await a.get(`/collection?userId=${b.userId}`)).cardIds, [reward.id]);
  await a.moveDays(1);

  const meB = await b.me();
  assert.equal(meB.streak, 0);
  assert.equal(meB.todayCompleted, false);
  assert.equal(meB.debugOffsetDays, 0);
  assert.deepEqual((await b.collection()).cardIds, []);
});

// ---------- login ----------

test('sign up refuses a short password, a bad email and an email already in use', async () => {
  const email = newEmail();
  const signUp = (changes) =>
    request('POST', '/auth/signup', { body: { email, password: PASSWORD, timezone: noonTimezone(), ...changes } });

  assertError(await signUp({ password: '12345' }), 400);
  assertError(await signUp({ email: 'not-an-email' }), 400);
  assertError(await signUp({ email: undefined }), 400);
  assertOk(await signUp({ password: '123456' }));
  assertError(await signUp({}), 409, 'email_taken');
  assertError(await signUp({ email: email.toUpperCase() }), 409, 'email_taken');
});

test('ten wrong passwords in 15 minutes lock that email, and only that one', async () => {
  const [locked, other] = await Promise.all([newUser(), newUser()]);
  const login = (email, password) => request('POST', '/auth/login', { body: { email, password } });

  for (let i = 0; i < 10; i++) {
    assertError(await login(locked.email, 'wrong-password'), 401, 'invalid_credentials');
  }
  assertError(await login(locked.email, PASSWORD), 429);
  assertOk(await login(other.email, PASSWORD));

  await sql`update login_failures set at = at - interval '15 minutes' where email = ${locked.email}`;
  assertOk(await login(locked.email, PASSWORD));
});

test('sending wrong passwords at the same moment does not get past the limit of ten', async () => {
  const { email } = await newUser();
  const responses = await Promise.all(
    Array.from({ length: 30 }, () => request('POST', '/auth/login', { body: { email, password: 'wrong-password' } })),
  );
  const checked = responses.filter((response) => response.status === 401).length;
  assert.ok(checked <= 10, `${checked} of 30 passwords were checked`);
});

// ---------- strange input ----------

test('search text with %, _, quotes and a backslash returns normal results', async () => {
  const user = await newUser();
  for (const q of ['%', '_', "'", '"', '\\', "_____'s", 'CHARizard', '%%', 'a_b', '&']) {
    const expected = ALL_CARDS.filter((card) =>
      [card.cardName, card.setName].some((text) => text.toLowerCase().includes(q.toLowerCase())),
    );
    const found = [];
    let cursor = '';
    do {
      const page = await user.get(`/cards?limit=100&q=${encodeURIComponent(q)}&cursor=${cursor}`);
      found.push(...page.items.map((card) => card.id));
      cursor = page.nextCursor;
    } while (cursor);
    assert.deepEqual(found.sort(), expected.map((card) => card.id).sort(), `search for ${q}`);
  }
});

test('search text over 100 characters is refused', async () => {
  const { token } = await newUser();
  assertOk(await request('GET', `/cards?q=${'a'.repeat(100)}`, { token }));
  assertError(await request('GET', `/cards?q=${'a'.repeat(101)}`, { token }), 400);
});

test('a broken cursor is refused, not a server error', async () => {
  const { token } = await newUser();
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const cursors = [
    'garbage', '%00', '{}', encode(null), encode([]), encode({ sortValue: 1, id: 2 }),
    encode({ sortValue: 'abc', id: 'c_0001' }), encode({ sortValue: '99999999999999', id: 'c_0001' }),
  ];
  for (const cursor of cursors) {
    assertError(await request('GET', `/cards?sort=price&cursor=${cursor}`, { token }), 400);
  }
});

test('odd limits, sorts and ids never cause a server error', async () => {
  const user = await newUser();
  const { token } = user;
  for (const query of ['limit=0', 'limit=-1', 'limit=abc', 'limit=1.5', 'limit=', 'sort=story', 'order=up', 'q=%00']) {
    const { status, text } = await request('GET', `/cards?${query}`, { token });
    assert.ok(status < 500, `${query} gave ${status}: ${text}`);
  }
  assert.equal((await user.get('/cards?limit=100000')).items.length, 100, 'the maximum is 100');
  assert.equal((await user.get('/cards')).items.length, 50, 'the default is 50');

  assertError(await request('GET', '/cards/nope', { token }), 404, 'card_not_found');
  for (const id of ["'", '%25', '%00', '%E0%A4%A', 'x'.repeat(2000)]) {
    const { status, text } = await request('GET', `/cards/${id}`, { token });
    assert.ok(status === 404 || status === 400, `/cards/${id.slice(0, 20)} gave ${status}: ${text}`);
  }
});

test('a missing, broken or wrongly typed body is refused, not a server error', async () => {
  const { token } = await newUser();
  const routes = [
    ['POST', '/auth/signup'], ['POST', '/auth/login'], ['PUT', '/me/timezone'],
    ['POST', '/daily/complete'], ['POST', '/debug/time'],
  ];
  for (const [method, path] of routes) {
    for (const rawBody of [undefined, '', '{', 'null', '[]', '"text"', '5', '{}']) {
      assertError(await request(method, path, { token, rawBody }), 400);
    }
    const form = { 'Content-Type': 'application/x-www-form-urlencoded' };
    assertError(await request(method, path, { token, rawBody: 'a=1&b=2', headers: form }), 400);
  }
  for (const deltaDays of [0, 2, '1', null]) {
    assertError(await request('POST', '/debug/time', { token, body: { deltaDays } }), 400);
  }
});

test('a zero byte in any text field is refused, not a server error', async () => {
  const user = await newUser();
  const { day, cards } = await user.daily();
  const { token } = user;
  const bad = 'a\u0000b';
  const good = { email: newEmail(), password: PASSWORD, timezone: noonTimezone() };

  assertError(await request('POST', '/auth/signup', { body: { ...good, email: `${bad}@test.pullday.dev` } }), 400);
  assertError(await request('POST', '/auth/signup', { body: { ...good, password: `password${bad}` } }), 400);
  assertError(await request('PUT', '/me/timezone', { token, body: { timezone: bad } }), 400);
  assertError(await user.tryFinish(finishRequest(day, cards, { requestId: bad })), 400);
});

// ---------- the switch for developer routes ----------

async function freePort() {
  const server = createServer().listen(0);
  await once(server, 'listening');
  const { port } = server.address();
  server.close();
  await once(server, 'close');
  return port;
}

async function withLocalServer(debugTools, run) {
  const port = await freePort();
  const env = { ...process.env, PORT: String(port), DATABASE_URL: process.env.DATABASE_URL_SESSION };
  delete env.DEBUG_TOOLS;
  if (debugTools !== undefined) env.DEBUG_TOOLS = debugTools;

  const folder = fileURLToPath(new URL('..', import.meta.url));
  const server = spawn(process.execPath, ['--import', 'tsx', 'src/dev-server.ts'], { cwd: folder, env });
  let output = '';
  server.stderr.on('data', (data) => (output += data));
  try {
    await Promise.race([
      once(server.stdout, 'data'),
      once(server, 'exit').then(() => assert.fail(`the local server stopped: ${output}`)),
    ]);
    await run(`http://localhost:${port}`);
  } finally {
    if (server.exitCode === null) {
      server.kill();
      await once(server, 'exit');
    }
  }
}

for (const debugTools of [undefined, '0']) {
  test(`developer routes are refused when the server switch is off (DEBUG_TOOLS=${debugTools})`, async () => {
    const { token } = await newUser();
    await withLocalServer(debugTools, async (baseUrl) => {
      assertOk(await request('GET', '/me', { baseUrl, token }));
      for (const path of ['/debug/time', '/debug/reset-today', '/debug/reset-account']) {
        const body = { deltaDays: 1 };
        assertError(await request('POST', path, { baseUrl, token, body }), 404);
        assertError(await request('POST', path, { baseUrl, body }), 404);
      }
      assert.equal((await request('GET', '/me', { baseUrl, token })).body.debugOffsetDays, 0);
    });
  });
}

// Supabase's firewall answers 403 to text that looks like an SQL attack, before our code runs.
// The local server has no firewall, so this shows what our own code does with it.
test('search text that looks like SQL is plain text to our server', async () => {
  const { token } = await newUser();
  await withLocalServer('0', async (baseUrl) => {
    for (const q of ["'; drop table cards; --", "' or 1=1", "' union select 1"]) {
      const page = assertOk(await request('GET', `/cards?q=${encodeURIComponent(q)}`, { baseUrl, token }));
      assert.deepEqual(page, { items: [], nextCursor: null });
    }
    assert.equal(assertOk(await request('GET', '/cards', { baseUrl, token })).items.length, 50);
  });
});

// ---------- Supabase's own API ----------

test("tables cannot be read or written through Supabase's own API with the public key", async () => {
  const key = process.env.SUPABASE_ANON_KEY;
  const headers = { apikey: key, Authorization: `Bearer ${key}` };
  const call = (method, path, body) => request(method, path, { baseUrl: SUPABASE_URL, headers, body });
  assertOk(await call('GET', '/auth/v1/settings')); // The key itself works.

  const schema = readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8');
  const tables = [...schema.matchAll(/create table if not exists public\.(\w+)/g)].map((match) => match[1]);
  assert.equal(tables.length, 7);

  for (const table of tables) {
    const read = await call('GET', `/rest/v1/${table}?limit=1`);
    assert.ok([401, 403, 404].includes(read.status), `${table} gave ${read.status}`);
    assert.ok(!Array.isArray(read.body), `${table} returned rows`);
    assert.equal(read.body.code, '42501', 'permission denied by the database');
  }
  const write = await call('POST', '/rest/v1/login_failures', { email: newEmail() });
  assert.ok([401, 403, 404].includes(write.status), `a write gave ${write.status}`);
});
