// The five accounts reset on every login, so these tests run one after another in this one file.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { addDays, ALL_CARDS, logIn, noonTimezone } from './helpers.mjs';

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

const signIn = (kind, timezone) => logIn(`${kind}@pullday.test`, 'pullday123', timezone);

after(async () => {
  // Signing in keeps `onboarded`, so it is put back with the debug route.
  for (const kind of Object.keys(ACCOUNTS)) await (await signIn(kind, HOME_TIMEZONE)).post('/debug/reset-account');
});

async function assertStartingState(kind, user) {
  const { streak, best, cards, daysAgo } = ACCOUNTS[kind];
  const me = await user.me();
  assert.equal(me.streak, streak, 'streak');
  assert.equal(me.bestStreak, best, 'best streak');
  assert.equal(me.lastCompletedDay, daysAgo === null ? null : addDays(me.today, -daysAgo));
  assert.equal(me.todayCompleted, daysAgo === 0);
  assert.equal(me.debugOffsetDays, 0);
  assert.equal(me.onboarded, kind !== 'new', 'onboarded');
  const localDay = new Intl.DateTimeFormat('en-CA', { timeZone: me.timezone }).format(new Date(me.serverTime));
  assert.equal(me.today, localDay);

  const { cardIds, items } = await user.collection();
  assert.equal(new Set(cardIds).size, cards, 'cards');
  assert.equal(cardIds.length, cards);
  if (kind === 'collector') assert.deepEqual([...cardIds].sort(), OWNED_300);
  else if (cards > 0) {
    // One card for each finished day, with no gaps.
    const days = Array.from({ length: cards }, (_, i) => addDays(me.lastCompletedDay, -i));
    assert.deepEqual(items.map((item) => item.acquiredDay), days);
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
      await assertStartingState(kind, await signIn(kind, timezone));
    }
  });

  test(`${kind} is back to this state after being used and signed in again`, async () => {
    const user = await signIn(kind, noonTimezone());
    const before = await user.me();
    const result = await user.finishToday();
    assert.equal(result.streak, before.todayCompleted ? before.streak : before.streak + 1);
    assert.equal(result.alreadyCompleted, before.todayCompleted);
    await user.moveDays(1);
    await user.finishToday();
    await user.setTimezone(noonTimezone(1));

    await assertStartingState(kind, await signIn(kind));
  });
}

test('POST /debug/reset-account puts a test account back to its starting state', async () => {
  const user = await signIn('today', noonTimezone());
  await user.finishToday();
  await user.moveDays(1);

  await user.post('/debug/reset-account');

  await assertStartingState('today', user);
});

test('new keeps `onboarded` after signing in again, until the account is reset', async () => {
  const user = await signIn('new');
  await user.post('/me/onboarded');
  const again = await signIn('new');
  assert.equal((await again.me()).onboarded, true);
  assert.equal((await again.post('/debug/reset-account')).onboarded, false);
});

test('the binder pages through the 300 cards of the collector', async () => {
  const user = await signIn('collector');
  const found = [];
  let cursor = '';
  do {
    const page = await user.get(`/cards?view=tile&filter=owned&sort=acquired&order=desc&limit=60&cursor=${cursor}`);
    assert.deepEqual(page.counts, { matching: 300, owned: 300, total: ALL_CARDS.length });
    assert.ok(page.items.every((card) => card.owned));
    found.push(...page.items.map((card) => card.id));
    cursor = page.nextCursor;
  } while (cursor);
  assert.equal(found.length, 300);
  assert.deepEqual(found.sort(), OWNED_300);
});
