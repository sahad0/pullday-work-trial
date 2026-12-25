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
const { nextPull, nextPullWords } = await import('./nextPull.ts');
const { MINUTE } = await import('../../utils/day.ts');

const INDIA = 'Asia/Kolkata';
const NEW_YORK = 'America/New_York';

const at = (time, day = '2026-12-24', zone = INDIA) => nextPull(Date.parse(time), day, zone);
const spoken = (clock) => nextPullWords(at(`2026-12-24T${clock}+05:30`).hours).spoken;

test('the hours are rounded up', () => {
  assert.equal(spoken('16:21'), 'Next pull in 8 hours');
  assert.equal(spoken('16:00'), 'Next pull in 8 hours');
  assert.equal(spoken('15:59:59'), 'Next pull in 9 hours');
  assert.equal(spoken('09:12'), 'Next pull in 15 hours');
  assert.equal(spoken('00:00'), 'Next pull in 24 hours');
});

test('1 hour from 23:00, and soon from 23:30', () => {
  assert.equal(spoken('22:59:59'), 'Next pull in 2 hours');
  assert.equal(spoken('23:00'), 'Next pull in 1 hour');
  assert.equal(spoken('23:29:59'), 'Next pull in 1 hour');
  assert.equal(spoken('23:30'), 'Next pull soon');
  assert.equal(spoken('23:59:59'), 'Next pull soon');
});

test('the next change is exactly when the words change', () => {
  assert.equal(at('2026-12-24T16:21+05:30').changesIn, 39 * MINUTE);
  assert.equal(at('2026-12-24T16:00+05:30').changesIn, 60 * MINUTE);
  assert.equal(at('2026-12-24T23:10+05:30').changesIn, 20 * MINUTE);
  assert.equal(at('2026-12-24T23:41+05:30').changesIn, 19 * MINUTE);

  let now = Date.parse('2026-12-24T00:00+05:30');
  const seen = [];
  while (now < Date.parse('2026-12-25T00:00+05:30')) {
    const { hours, changesIn } = nextPull(now, '2026-12-24', INDIA);
    seen.push(hours);
    now += changesIn;
  }
  assert.deepEqual(
    seen,
    Array.from({ length: 25 }, (_, index) => 24 - index),
  );
});

test('after midnight it stays soon, and does not look again at once', () =>
  assert.deepEqual(at('2026-12-25T00:00:01+05:30'), { hours: 0, changesIn: MINUTE }));

test('a day that is ahead of the phone, after a flight west', () =>
  assert.equal(at('2026-12-24T20:00+05:30', '2026-12-25').hours, 28));

test('real hours, also when the clocks change that night', () => {
  // On March 14 the clock goes from 2:00 to 3:00, on November 7 from 2:00 back to 1:00.
  assert.equal(at('2027-03-14T00:30-05:00', '2027-03-14', NEW_YORK).hours, 23);
  assert.equal(at('2027-11-07T00:30-04:00', '2027-11-07', NEW_YORK).hours, 25);
});
