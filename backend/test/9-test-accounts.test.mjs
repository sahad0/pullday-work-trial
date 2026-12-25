// These tests make their own accounts of each kind, so they never touch the five that people use.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import {
  addDays,
  ALL_CARDS,
  assertError,
  connectToDatabase,
  deckFromSpec,
  finishRequest,
  logIn,
  newUser,
  noonTimezone,
  PASSWORD,
} from './helpers.mjs';

const HOME_TIMEZONE = 'Asia/Kolkata';
const TIMEZONES = [HOME_TIMEZONE, 'Pacific/Kiritimati', 'Pacific/Pago_Pago'];

const OWNED_300 = ALL_CARDS.map((card) => card.id)
  .filter((id) => Number(id.slice(2)) % 6 === 1)
  .slice(0, 300);

// daysAgo: when the last finished day was. null means never.
const ACCOUNTS = {
  new: { streak: 0, best: 0, cards: 0, daysAgo: null },
  today: { streak: 12, best: 12, cards: 12, daysAgo: 1 },
  done: { streak: 30, best: 30, cards: 30, daysAgo: 0 },
  missed: { streak: 0, best: 40, cards: 40, daysAgo: 2 },
  collector: { streak: 0, best: 0, cards: 300, daysAgo: null },
};

const sql = connectToDatabase();
after(() => sql.end());

// A new account of this kind, with nothing built yet. Returns the function that signs in to it.
async function newSeedAccount(kind) {
  const { email, userId } = await newUser();
  await sql`update users set seed_kind = ${kind}, created_at = 'epoch' where id = ${userId}`;
  return (timezone) => logIn(email, PASSWORD, timezone);
}

// As if the account was last built `days` days ago.
const buildEarlier = (user, days) =>
  sql`update users set created_at = created_at - ${days} * interval '1 day' where id = ${user.userId}`;

// As if its challenges were also finished `days` days earlier.
async function makeOlder(user, days) {
  await buildEarlier(user, days);
  await sql`
    update completions set received_at = received_at - ${days} * interval '1 day'
    where user_id = ${user.userId}`;
}

async function readState(user) {
  const { serverTime, ...me } = await user.me();
  return { me, collection: await user.collection() };
}

async function assertStartingState(kind, user) {
  const { streak, best, cards, daysAgo } = ACCOUNTS[kind];
  const me = await user.me();
  assert.equal(me.streak, streak, 'streak');
  assert.equal(me.bestStreak, best, 'best streak');
  assert.equal(me.lastCompletedDay, daysAgo === null ? null : addDays(me.today, -daysAgo));
  assert.equal(me.todayCompleted, daysAgo === 0);
  assert.equal(me.debugOffsetDays, 0);
  assert.equal(me.onboarded, kind !== 'new', 'onboarded');
  const localDay = new Intl.DateTimeFormat('en-CA', { timeZone: me.timezone }).format(
    new Date(me.serverTime),
  );
  assert.equal(me.today, localDay);

  const { cardIds, items } = await user.collection();
  assert.equal(new Set(cardIds).size, cards, 'cards');
  assert.equal(cardIds.length, cards);
  if (kind === 'collector') assert.deepEqual([...cardIds].sort(), OWNED_300);
  else if (cards > 0) {
    // One card for each finished day, with no gaps.
    const days = Array.from({ length: cards }, (_, i) => addDays(me.lastCompletedDay, -i));
    assert.deepEqual(
      items.map((item) => item.acquiredDay),
      days,
    );
  }

  const daily = await user.daily();
  assert.equal(daily.completed, daysAgo === 0);
  assert.equal(daily.reward !== null, daysAgo === 0);
}

const NAMES = {
  new: 'new: nothing done',
  today: 'today: streak 12, today not done, 12 cards',
  done: 'done: streak 30, today done, 30 cards',
  missed: 'missed: streak 0, best 40, 40 cards',
  collector: 'collector: 300 cards, no streak, today not done',
};

for (const kind of Object.keys(ACCOUNTS)) {
  test(`${NAMES[kind]} (in three timezones)`, async () => {
    for (const timezone of TIMEZONES) {
      const signIn = await newSeedAccount(kind);
      await assertStartingState(kind, await signIn(timezone));
    }
  });

  test(`${kind} keeps what was done on the same day, and is back to this state on the next`, async () => {
    const signIn = await newSeedAccount(kind);
    const user = await signIn(noonTimezone());
    const before = await user.me();
    const result = await user.finishToday();
    assert.equal(result.streak, before.todayCompleted ? before.streak : before.streak + 1);
    assert.equal(result.alreadyCompleted, before.todayCompleted);
    await user.moveDays(1);
    await user.finishToday();
    await user.setTimezone(noonTimezone(1));
    await user.post('/me/onboarded');
    const used = await readState(user);

    const second = await signIn();
    assert.deepEqual(await readState(second), used);
    assert.deepEqual(await readState(user), used, 'the first phone is still signed in');

    await makeOlder(user, 1);
    await assertStartingState(kind, await signIn());
  });
}

test('missed cannot finish yesterday afterwards: its cards were never sent, so the streak stays broken', async () => {
  const signIn = await newSeedAccount('missed');
  const user = await signIn(noonTimezone());
  const { day: today } = await user.daily();
  const yesterday = addDays(today, -1);

  // The right cards for yesterday, so the refusal is only about the download.
  const response = await user.tryFinish(
    finishRequest(yesterday, deckFromSpec(user.userId, yesterday)),
  );

  assertError(response, 422, 'not_issued');
  await assertStartingState('missed', user);
  assert.equal((await user.finishToday()).streak, 1, 'a new streak, not 42');
});

for (const kind of ['today', 'done']) {
  test(`${kind}, built yesterday, and a phone that was still signed in only loaded today's cards: a new sign-in rebuilds it`, async () => {
    const signIn = await newSeedAccount(kind);
    const user = await signIn(noonTimezone());
    // The state of yesterday: the finished days are one day older too.
    await makeOlder(user, 1);
    await sql`update completions set day = day - 1000 where user_id = ${user.userId}`;
    await sql`update completions set day = day + 999 where user_id = ${user.userId}`;
    assert.equal((await user.daily()).completed, false);

    await assertStartingState(kind, await signIn());
  });
}

test('built yesterday but finished today by a phone that was still signed in: a new sign-in keeps it', async () => {
  const signIn = await newSeedAccount('today');
  const user = await signIn(noonTimezone());
  await buildEarlier(user, 1);
  await user.finishToday();
  const used = await readState(user);

  assert.deepEqual(await readState(await signIn()), used);

  await user.post('/debug/reset-account');
  await assertStartingState('today', user);
});

test('npm run setup asks for a rebuild, also when the account was used today', async () => {
  const signIn = await newSeedAccount('today');
  const user = await signIn(noonTimezone());
  await user.finishToday();
  await sql`update users set created_at = 'epoch' where id = ${user.userId}`;

  await assertStartingState('today', await signIn());
});

test('POST /debug/reset-account puts a test account back to its starting state', async () => {
  const signIn = await newSeedAccount('today');
  const user = await signIn(noonTimezone());
  await user.finishToday();
  await user.moveDays(1);

  await user.post('/debug/reset-account');

  await assertStartingState('today', user);
});

test('after a reset, signing in on the same day keeps what was done since', async () => {
  const signIn = await newSeedAccount('new');
  const user = await signIn();
  await makeOlder(user, 1);
  await user.post('/debug/reset-account');
  await user.post('/me/onboarded');
  await user.finishToday();

  const me = await (await signIn()).me();
  assert.equal(me.streak, 1);
  assert.equal(me.onboarded, true);
  assert.equal((await user.post('/debug/reset-account')).onboarded, false);
});

for (const days of [1, -1]) {
  test(`moving the day by ${days} does not rebuild the account at the next sign-in`, async () => {
    const signIn = await newSeedAccount('today');
    const user = await signIn(noonTimezone());
    await user.moveDays(days);
    const moved = await readState(user);

    assert.deepEqual(await readState(await signIn()), moved);
    assert.equal(moved.me.debugOffsetDays, days);
  });
}

test('five sign-ins at the same moment on a new day build the account once', async () => {
  const signIn = await newSeedAccount('done');
  const users = await Promise.all(Array.from({ length: 5 }, () => signIn(noonTimezone())));
  for (const user of users) await assertStartingState('done', user);
});

test('the binder pages through the 300 cards of the collector', async () => {
  const signIn = await newSeedAccount('collector');
  const user = await signIn();
  const found = [];
  let cursor = '';
  do {
    const page = await user.get(
      `/cards?view=tile&filter=owned&sort=acquired&order=desc&limit=60&cursor=${cursor}`,
    );
    assert.deepEqual(page.counts, { matching: 300, owned: 300, total: ALL_CARDS.length });
    assert.ok(page.items.every((card) => card.owned));
    found.push(...page.items.map((card) => card.id));
    cursor = page.nextCursor;
  } while (cursor);
  assert.equal(found.length, 300);
  assert.deepEqual(found.sort(), OWNED_300);
});
