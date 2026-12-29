// Where everything in the price chart goes. Only numbers, measured on the design: a poster DESIGN_WIDTH wide.
// Tested in prices.test.mjs.
import { DESIGN_WIDTH } from '@/utils/scale';

import type { Prices } from './prices';

// Where the line is, for what stands there until the prices are known.
export const PLOT = { left: 30, top: 540, width: 352, height: 148 };

const FIRST_X = 46; // the first week. Away from the edge, where Android takes the finger for "back"
const LAST_X = 366;
const HIGH_Y = PLOT.top; // the highest and the lowest price
const LOW_Y = PLOT.top + PLOT.height;
const MONTHS_Y = 738;
const POLE_END = 712;
const NOW_BOTTOM = 524; // The small "now" is never lower, so it stays clear of a high last week.
const NOW_ABOVE = 46; // from the bottom of "now" down to its week
const CARD_BOTTOM = 496;
const ABOVE = 8; // some space above the gold card
const BELOW = 16; // and below the months

const EDGE_ROOM = 16; // The gold card stops here.
const TEXT_LEFT = PLOT.left;
const TEXT_RIGHT = PLOT.left + PLOT.width;

// A calm card must look calm: the height of the chart is never less than this part of the first price.
const SMALLEST_RANGE = 0.15;
const LARGEST_TEXT = 1.3; // how far the font size of the phone can enlarge the text in the chart

export type ChartLayout = ReturnType<typeof chartLayout>;

// Every y counts from the top of the canvas, and `top` is where the canvas starts on the poster.
export function chartLayout({ cents, high, low, last }: Prices, width: number, fontScale: number) {
  const unit = width / DESIGN_WIDTH;
  const text = unit * Math.min(Math.max(fontScale, 1), LARGEST_TEXT);
  const cardHeight = 84 * text;
  const top = CARD_BOTTOM * unit - cardHeight - ABOVE * unit;
  const place = (y: number) => y * unit - top;

  const middle = (cents[high] + cents[low]) / 2;
  const range = Math.max(cents[high] - cents[low], cents[0] * SMALLEST_RANGE);
  const middleY = (HIGH_Y + LOW_Y) / 2;
  const ys = cents.map((price) => place(middleY - ((price - middle) / range) * (LOW_Y - HIGH_Y)));

  const nowBottom = Math.min(ys[last] - NOW_ABOVE * unit, place(NOW_BOTTOM));
  const monthsY = place(MONTHS_Y) + (text - unit) * 30;
  return {
    unit,
    text, // the size of 1 in the texts: `unit`, and larger with a large font
    top,
    width,
    height: monthsY + BELOW * unit,
    firstX: FIRST_X * unit,
    step: ((LAST_X - FIRST_X) * unit) / Math.max(1, last),
    last,
    ys,
    monthsY,
    poleEnd: place(POLE_END),
    edgeRoom: EDGE_ROOM * unit,
    textLeft: TEXT_LEFT * unit,
    textRight: TEXT_RIGHT * unit,
    now: { width: 58 * text, height: 32 * text, top: nowBottom - 32 * text },
    card: { width: 158 * text, height: cardHeight, top: place(CARD_BOTTOM) - cardHeight },
  };
}

// The week nearest to the finger. Past the ends it is the first or the last one.
export function nearestWeek(
  touchX: number,
  { firstX, step, last }: Pick<ChartLayout, 'firstX' | 'step' | 'last'>,
) {
  'worklet';
  return Math.max(0, Math.min(last, Math.round((touchX - firstX) / step)));
}

// The height of the line between two weeks. `place` 2.5 is in the middle of the third and the fourth week.
export function heightAt(place: number, ys: number[]) {
  'worklet';
  const week = Math.max(0, Math.min(ys.length - 1, Math.floor(place)));
  const next = Math.min(ys.length - 1, week + 1);
  return ys[week] + (ys[next] - ys[week]) * (place - week);
}

// The months below the chart: the first and the last week with their day, and between them each new month.
export function monthLabels(days: string[]) {
  const last = days.length - 1;
  const month = (week: number) => days[week].split(' ')[0].toLowerCase();
  return days.flatMap((day, week) => {
    if (week === 0 || week === last) return [{ week, text: day.toLowerCase() }];
    const isNew = month(week) !== month(week - 1) && week < last - 1;
    return isNew ? [{ week, text: month(week) }] : [];
  });
}
