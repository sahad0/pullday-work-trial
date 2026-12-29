// What the price of a card did, in numbers and in words. Only counts. Tested in prices.test.mjs.
import type { ServerCard } from '@/api/types';
import { formatMonthDay } from '@/utils/day';
import { formatDifference, formatPrice } from '@/utils/format';

export type Prices = ReturnType<typeof readPrices>;

// The weekly prices, oldest first. The last week is "now". `high` and `low` are places in the list, and the
// first week counts when a price was reached twice.
export function readPrices(history: ServerCard['priceHistory']) {
  const cents = history.map((week) => week.priceCents);
  const high = cents.indexOf(Math.max(...cents));
  const low = cents.indexOf(Math.min(...cents));
  return {
    cents,
    days: history.map((week) => formatMonthDay(week.date)), // "Aug 10"
    high,
    low,
    last: cents.length - 1,
    isFlat: high === low,
  };
}

// "down 20¢" and "1.3% since Aug 10".
export function changeWords({ cents, days, last }: Prices) {
  const change = cents[last] - cents[0];
  const since = `since ${days[0]}`;
  if (change === 0) return { change: 'no change', since, isUp: false };

  const percent = ((Math.abs(change) / cents[0]) * 100).toFixed(1);
  return {
    change: `${change > 0 ? 'up' : 'down'} ${formatDifference(Math.abs(change))}`,
    since: `${percent}% ${since}`,
    isUp: change > 0,
  };
}

// The three lines on the gold card while the finger is on a week.
export function weekWords({ cents, days, last }: Prices, week: number) {
  const price = formatPrice(cents[week]);
  if (week === last) return { title: 'right now', price, compared: 'slide back in time' };

  const difference = cents[week] - cents[last];
  const amount = formatDifference(Math.abs(difference));
  let compared = 'same as now';
  if (difference !== 0) compared = `${amount} ${difference > 0 ? 'more' : 'less'} than now`;
  return { title: `week of ${days[week].toLowerCase()}`, price, compared };
}

// "aug 24", or "now" for the last week.
export const shortWeek = ({ days, last }: Prices, week: number) =>
  week === last ? 'now' : days[week].toLowerCase();

// The whole chart as one sentence, for a screen reader.
export function spokenPrices(prices: Prices) {
  const { cents, days, high, low, last, isFlat } = prices;
  const weeks = `Price, ${cents.length} weeks`;
  if (isFlat) return `${weeks}, always ${formatPrice(cents[0])}.`;
  const at = (week: number) =>
    `${formatPrice(cents[week])} ${week === last ? 'now' : `on ${days[week]}`}`;
  return `${weeks}, from ${formatPrice(cents[0])} to ${formatPrice(cents[last])}, lowest ${at(low)}, highest ${at(high)}.`;
}
