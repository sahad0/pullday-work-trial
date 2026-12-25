// yarn test. Plain Node (22.18 or newer) reads the TypeScript files itself.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// Node does not know the "@/" of tsconfig.json.
const src = new URL('../../', import.meta.url);
registerHooks({
  resolve: (name, context, next) =>
    next(name.startsWith('@/') ? new URL(`${name.slice(2)}.ts`, src).href : name, context),
});
const { buildWeek, spokenWeek } = await import('./week.ts');

const wonCards = ['2026-12-23', '2026-12-22'].map((acquiredDay) => ({
  cardId: acquiredDay,
  acquiredDay,
}));
const lastDays = (today, unsentDay) =>
  buildWeek(today, '2026-12-23', wonCards, unsentDay)
    .slice(-3)
    .map(({ status }) => status);

test('a missed day ends the streak', () =>
  assert.deepEqual(lastDays('2026-12-25'), ['done', 'missed', 'today']));

test('a finished day that is not sent yet does not look missed the next day', () =>
  assert.deepEqual(lastDays('2026-12-25', '2026-12-24'), ['done', 'done', 'today']));

test('on the day itself it waits for the server', () =>
  assert.deepEqual(lastDays('2026-12-24', '2026-12-24'), ['done', 'done', 'today']));

test('a day missed after the unsent day is still missed', () =>
  assert.deepEqual(lastDays('2026-12-26', '2026-12-24'), ['done', 'missed', 'today']));

const spoken = (statuses) =>
  spokenWeek(statuses.map((status, index) => ({ day: `2026-12-${20 + index}`, status })));

test('a week without a missed day is one short text', () =>
  assert.equal(
    spoken(['done', 'done', 'done', 'done', 'done', 'done', 'today']),
    'You finished 6 of the last 7 days. Today is not done yet.',
  ));

test('a missed day is named', () =>
  assert.equal(
    spoken(['done', 'done', 'done', 'missed', 'done', 'done', 'done']),
    'You finished 6 of the last 7 days. You missed Wednesday. Today is done.',
  ));

test('more missed days are one list', () =>
  assert.equal(
    spoken(['done', 'missed', 'done', 'missed', 'done', 'missed', 'today']),
    'You finished 3 of the last 7 days. You missed Monday, Wednesday and Friday. Today is not done yet.',
  ));
