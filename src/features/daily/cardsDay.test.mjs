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
const { finishDay, isTooOld } = await import('./cardsDay.ts');

test('the cards of today and of yesterday can be finished', () => {
  assert.equal(isTooOld('2026-12-24', '2026-12-24'), false);
  assert.equal(isTooOld('2026-12-23', '2026-12-24'), false);
  assert.equal(isTooOld('2026-12-31', '2027-01-01'), false);
});

test('older cards are closed', () => {
  assert.equal(isTooOld('2026-12-22', '2026-12-24'), true);
  assert.equal(isTooOld('2026-12-30', '2027-01-01'), true);
});

test('cards of a day ahead of the phone, after a flight west, can be finished', () =>
  assert.equal(isTooOld('2026-12-25', '2026-12-24'), false));

test('a finish on the day of the cards counts for that day', () =>
  assert.equal(finishDay('2026-12-24', '2026-12-24'), '2026-12-24'));

test('a finish after midnight counts for the new day', () => {
  assert.equal(finishDay('2026-12-23', '2026-12-24'), '2026-12-24');
  assert.equal(finishDay('2026-12-31', '2027-01-01'), '2027-01-01');
});

test('when the phone is on an earlier day than the cards, the finish counts for the day of the cards', () => {
  assert.equal(finishDay('2026-12-25', '2026-12-24'), '2026-12-25');
  assert.equal(finishDay('2027-01-01', '2026-12-31'), '2027-01-01');
});
