// Shared by every test file. The tests talk to a running server over HTTP.
// API_URL picks the server. Without it, the hosted one from .env.local is used.
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';

process.loadEnvFile(fileURLToPath(new URL('../.env.local', import.meta.url)));

export const SUPABASE_URL = process.env.SUPABASE_URL;
export const API_URL = process.env.API_URL || `${SUPABASE_URL}/functions/v1/api`;
export const ALL_CARDS = JSON.parse(
  readFileSync(new URL('../../data/cards.json', import.meta.url), 'utf8'),
);

// ---------- requests ----------

export async function request(
  method,
  path,
  { token, body, rawBody, headers, baseUrl = API_URL } = {},
) {
  const response = await fetch(baseUrl + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...headers,
    },
    body: rawBody ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // Left as null. The status and text are still reported.
  }
  return { status: response.status, body: json, text };
}

export function assertOk(response) {
  assert.equal(
    response.status,
    200,
    `expected 200, got ${response.status}: ${response.text.slice(0, 300)}`,
  );
  return response.body;
}

// Checks the status, the error code and the shape every error has.
export function assertError(response, status, code) {
  assert.equal(
    response.status,
    status,
    `expected ${status}, got ${response.status}: ${response.text.slice(0, 300)}`,
  );
  assert.equal(typeof response.body?.error?.code, 'string', 'error.code is missing');
  assert.equal(typeof response.body.error.message, 'string', 'error.message is missing');
  if (code) assert.equal(response.body.error.code, code);
}

// ---------- users ----------

export const PASSWORD = 'test-password';

export function newEmail() {
  return `t-${randomUUID()}@test.pullday.dev`;
}

// A timezone where it is about noon now, so the real midnight never falls inside a test.
// noonTimezone(1) is one hour further east: another timezone, but the same day.
// The hour is read once, so a test that runs across a full hour still gets matching names.
const START_HOUR = new Date().getUTCHours();
export function noonTimezone(hoursEast = 0) {
  const offset = 12 - START_HOUR + hoursEast;
  // The sign in these names is reversed: Etc/GMT-5 is 5 hours ahead of UTC.
  return offset >= 0 ? `Etc/GMT-${offset}` : `Etc/GMT+${-offset}`;
}

export async function newUser(timezone = noonTimezone()) {
  const email = newEmail();
  const session = assertOk(
    await request('POST', '/auth/signup', { body: { email, password: PASSWORD, timezone } }),
  );
  return { email, ...actAs(session) };
}

export async function logIn(email, password, timezone) {
  return {
    email,
    ...actAs(
      assertOk(await request('POST', '/auth/login', { body: { email, password, timezone } })),
    ),
  };
}

function actAs({ token, userId }) {
  const get = async (path) => assertOk(await request('GET', path, { token }));
  const post = async (path, body = {}) => assertOk(await request('POST', path, { token, body }));
  return {
    token,
    userId,
    me: () => get('/me'),
    daily: () => get('/daily'),
    collection: () => get('/collection'),
    get,
    post,
    setTimezone: async (timezone) =>
      assertOk(await request('PUT', '/me/timezone', { token, body: { timezone } })),
    // Returns the raw response, so a test can check a refusal.
    tryFinish: (body) => request('POST', '/daily/complete', { token, body }),
    finish: (day, cards) => post('/daily/complete', finishRequest(day, cards)),
    finishToday: async () => {
      const { day, cards } = await get('/daily');
      return post('/daily/complete', finishRequest(day, cards));
    },
    // The debug route moves one day per call.
    moveDays: async (count) => {
      for (let i = 0; i < Math.abs(count); i++)
        await post('/debug/time', { deltaDays: Math.sign(count) });
    },
  };
}

// ---------- daily ----------

// `cards` is a list of cards from GET /daily, or a list of ids.
export function finishRequest(day, cards, changes = {}) {
  return {
    day,
    requestId: randomUUID(),
    completedAt: new Date().toISOString(),
    answers: cards.map((card) => ({ cardId: card.id ?? card, guess: 'rare' })),
    ...changes,
  };
}

export function addDays(day, count) {
  return new Date(Date.parse(day) + count * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

// The deck formula from SPEC.md. Lets a test name a day's cards without downloading them.
export function deckFromSpec(userId, day) {
  const rank = (id) =>
    createHash('md5').update(`${userId}:${day}:${process.env.DECK_SECRET}:${id}`).digest('hex');
  return ALL_CARDS.map(({ id }) => ({ id, rank: rank(id) }))
    .sort((a, b) => (a.rank < b.rank ? -1 : 1))
    .slice(0, 8)
    .map(({ id }) => id);
}

// ---------- database ----------

// Only for states that HTTP cannot reach, such as a session that ran out.
export function connectToDatabase() {
  return postgres(process.env.DATABASE_URL_SESSION, { max: 1, prepare: false, onnotice: () => {} });
}
