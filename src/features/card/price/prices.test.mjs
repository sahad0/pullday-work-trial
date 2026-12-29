// yarn test. The words and the places of the price chart.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

const src = new URL('../../../', import.meta.url);
registerHooks({
  resolve(name, context, next) {
    if (name === 'react-native')
      return {
        url: 'data:text/javascript,export const Dimensions = { get: () => ({ width: 412, height: 915 }) }',
        shortCircuit: true,
      };
    if (name.startsWith('@/')) return next(new URL(`${name.slice(2)}.ts`, src).href, context);
    if (name.startsWith('./') && !name.endsWith('.ts')) return next(`${name}.ts`, context);
    return next(name, context);
  },
});

const { changeWords, readPrices, shortWeek, spokenPrices, weekWords } = await import('./prices.ts');
const { chartLayout, heightAt, monthLabels, nearestWeek } = await import('./chartLayout.ts');

const FIRST_DAY = Date.UTC(2026, 7, 10);
const WEEK = 7 * 24 * 60 * 60 * 1000;
const read = (cents) =>
  readPrices(
    cents.map((priceCents, week) => ({
      date: new Date(FIRST_DAY + week * WEEK).toISOString().slice(0, 10),
      priceCents,
    })),
  );

// The real prices of Donquixote Rosinante, the card of the design.
const rosinante = read([
  1507, 1495, 1551, 1441, 1321, 1338, 1386, 1379, 1402, 1442, 1475, 1493, 1487,
]);
const rising = read([691, 644, 700, 1296]);
const flat = read(Array(13).fill(1487));

test('the change since the first week', () => {
  assert.deepEqual(changeWords(rosinante), {
    change: 'down 20¢',
    since: '1.3% since Aug 10',
    isUp: false,
  });
  assert.deepEqual(changeWords(rising), {
    change: 'up $6.05',
    since: '87.6% since Aug 10',
    isUp: true,
  });
  assert.deepEqual(changeWords(flat), { change: 'no change', since: 'since Aug 10', isUp: false });
});

test('the gold card compares a week with now', () => {
  assert.deepEqual(weekWords(rosinante, 6), {
    title: 'week of sep 21',
    price: '$13.86',
    compared: '$1.01 less than now',
  });
  assert.equal(weekWords(rosinante, 0).compared, '20¢ more than now');
  assert.equal(weekWords(flat, 3).compared, 'same as now');
  assert.deepEqual(weekWords(rosinante, 12), {
    title: 'right now',
    price: '$14.87',
    compared: 'slide back in time',
  });
});

test('high and low name the first week that reached them', () => {
  assert.equal(shortWeek(rosinante, rosinante.high), 'aug 24');
  assert.equal(shortWeek(rosinante, rosinante.low), 'sep 7');
  assert.equal(shortWeek(rising, rising.high), 'now');
  assert.equal(read([5, 9, 9, 5]).high, 1);
});

test('a screen reader hears the whole chart', () => {
  assert.equal(
    spokenPrices(rosinante),
    'Price, 13 weeks, from $15.07 to $14.87, lowest $13.21 on Sep 7, highest $15.51 on Aug 24.',
  );
  assert.equal(spokenPrices(flat), 'Price, 13 weeks, always $14.87.');
});

test('the finger picks the nearest week, and stops at the ends', () => {
  const chart = chartLayout(rosinante, 412, 1);
  const at = (week) => chart.firstX + week * chart.step;
  assert.equal(nearestWeek(at(6), chart), 6);
  assert.equal(nearestWeek(at(6) + chart.step * 0.49, chart), 6);
  assert.equal(nearestWeek(at(6) + chart.step * 0.51, chart), 7);
  assert.equal(nearestWeek(0, chart), 0);
  assert.equal(nearestWeek(412, chart), 12);
});

test('between two weeks the marker follows the line', () => {
  assert.equal(heightAt(0, [10, 20, 40]), 10);
  assert.equal(heightAt(1.5, [10, 20, 40]), 30);
  assert.equal(heightAt(2, [10, 20, 40]), 40);
});

test('a flat price is a level line in the middle, and a calm one does not fill the height', () => {
  const { ys } = chartLayout(flat, 412, 1);
  assert.equal(new Set(ys).size, 1);

  const height = (prices) => {
    const chart = chartLayout(prices, 412, 1);
    return Math.max(...chart.ys) - Math.min(...chart.ys);
  };
  assert.equal(Math.round(height(rising)), 148);
  assert.ok(height(read([1000, 1010, 1000])) < 20);
});

test('every place is inside the canvas, on every width and font size', () => {
  for (const width of [200, 320, 412, 800])
    for (const fontScale of [0.85, 1, 1.3, 2])
      for (const prices of [rosinante, rising, flat]) {
        const { ys, now, card, monthsY, height } = chartLayout(prices, width, fontScale);
        for (const y of [...ys, now.top, card.top, monthsY]) assert.ok(y > 0 && y < height, `${y}`);
      }
});

test('the months below the chart', () => {
  assert.deepEqual(monthLabels(rosinante.days), [
    { week: 0, text: 'aug 10' },
    { week: 4, text: 'sep' },
    { week: 8, text: 'oct' },
    { week: 12, text: 'nov 2' },
  ]);
});
