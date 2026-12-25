// Where everything on the yellow poster goes, while a pull is waiting. Only numbers, measured on the design,
// for a screen DESIGN_WIDTH wide. Every y counts from the bottom of the streak.
import { CARD_RATIO } from '@/components/BlankCard';
import { giantWidth } from '@/utils/giantText';
import { DESIGN_WIDTH, scale } from '@/utils/scale';

import { TEXT_MARGIN } from './layout';
import {
  buttonTop,
  edgeRise,
  LARGEST,
  line,
  SLOPE,
  SMALLEST_UNIT,
  WORD_GAP,
  type Line,
} from './posterLayout';

export const MIN_HEIGHT = scale(212); // Below this Today scrolls.

// The words from the bottom up: the space above the button, how far each line is above the small text, and
// how high all lines are together.
const TALL = {
  below: 15,
  text: 21,
  second: { size: 96, up: 54 },
  first: { size: 78, up: 150 },
  intro: { size: 29, up: 219 },
  height: 239,
};
// With little room the two giant words share one line.
const SHORT = {
  below: 12,
  text: 19,
  giant: { size: 56, up: 31 },
  intro: { size: 20, up: 80 },
  height: 94,
};
// The "y" of "your" hangs down to the left end of the first giant word. A word that starts with a tall letter,
// like "first", is only so large that it stays below that tail.
const STARTS_TALL = /^[bfhkl]/;
const TAIL = 0.27; // how far a "y" hangs below its line, as a part of the font size
const TALL_LETTER = 0.79; // how high an "f" is, the same way
const TAIL_SPACE = 6;

const SPACE = 8; // between the top edge of the poster and the words
const CARDS_ABOVE = 58; // The least room above the poster, in the middle of the screen. The cards stick out there.
const SMALLEST = 0.65; // Smaller than this, the words get the short layout.

// The small text grows at most this much with the font size of the phone. At 1.4 it would touch the card.
const TEXT_GROWTH = 1.3;

const SHORT_CARDS = 0.58; // the size of the cards in the short layout
const CARD_ROOM = 1.95; // how high a tilted card is with its dark edge and some space, as a part of its width

// `middle` is the middle of the card, counted from the right side of the screen. `above` is how far its top is
// above the edge of the poster. The last card is in front.
const PAIR = [
  { back: 'gold', width: 130, middle: 117, above: 37, angle: -7 },
  { back: 'sparkle', width: 130, middle: 73, above: 37, angle: 10 },
] as const;
const KEEPSAKE = { width: 140, middle: 79, above: 46 };
const TAKEN = { pair: 190, keepsake: 169 }; // how much of the right side is for the cards

export type PullLayout = ReturnType<typeof pullLayout>;

// `height` is the room from the streak to the tab bar. What does not fit gets smaller, all of it together.
export function pullLayout(screenWidth: number, height: number) {
  const floor = buttonTop(Math.max(height, MIN_HEIGHT));
  const largest = Math.min(LARGEST, screenWidth / DESIGN_WIDTH);
  const rise = edgeRise(screenWidth);

  const tallUnit = Math.min(
    largest,
    (floor - rise) / (CARDS_ABOVE + SPACE + TALL.height + TALL.below),
  );
  const short = tallUnit < SMALLEST;
  const words = short ? SHORT : TALL;
  // In the short layout the right end of the edge is at the very top.
  const shortUnit =
    (floor - rise - (screenWidth / 2) * SLOPE) / (SPACE + SHORT.height + SHORT.below);
  const unit = short ? Math.max(SMALLEST_UNIT, Math.min(largest, shortUnit)) : tallUnit;
  const base = floor - words.below * unit; // the line the small text stands on

  return {
    short,
    screenWidth,
    floor,
    unit,
    base,
    edge: base - (words.height + SPACE) * unit - rise,
    cardUnit: short ? Math.min(SHORT_CARDS * largest, floor / CARD_ROOM / KEEPSAKE.width) : unit,
  };
}

// The place of a card. x is the distance of its middle from the middle of the screen, y is its top.
function cardPlace(
  { short, screenWidth, floor, edge, cardUnit }: PullLayout,
  card: { width: number; middle: number; above: number },
) {
  const width = card.width * cardUnit;
  return {
    width,
    x: screenWidth / 2 - card.middle * cardUnit,
    // In the short layout the card stands just above the button.
    y: short ? floor - width * (CARD_ROOM - 0.1) : edge - card.above * cardUnit,
  };
}

// The gold and the violet card.
export const pairPlaces = (layout: PullLayout) =>
  PAIR.map((card) => ({ back: card.back, angle: card.angle, ...cardPlace(layout, card) }));

// The one card with the best streak, after a missed day.
export function keepsakePlace(layout: PullLayout) {
  const { width, x, y } = cardPlace(layout, KEEPSAKE);
  return { width, left: layout.screenWidth / 2 + x - width / 2, top: y };
}

// The middle of the two cards on the screen, for the flight from signing in. `art` is the room of the poster.
export const pairMiddles = (screenWidth: number, art: { top: number; height: number }) =>
  pairPlaces(pullLayout(screenWidth, art.height)).map(({ x, y, width, angle }) => ({
    x: screenWidth / 2 + x,
    y: art.top + y + width / CARD_RATIO / 2,
    size: width,
    rotate: angle,
  }));

// "your daily pull", or "fresh start" without the small word.
export type PullWords = { intro?: string; first: string; second: string; text: string };

// The giant words, each as large as fits beside the cards, and the small text below them. Only that
// text follows `fontScale`, the font size of the phone.
export function pullLines(
  { short, screenWidth, unit, cardUnit, base }: PullLayout,
  words: PullWords,
  corner: keyof typeof TAKEN,
  fontScale: number,
) {
  const { intro, first, second } = words;
  const room = screenWidth - TEXT_MARGIN - TAKEN[corner] * cardUnit;
  const sizes = short ? SHORT : TALL;
  const belowTail = (up: number) =>
    intro && STARTS_TALL.test(first)
      ? (sizes.intro.up - sizes.intro.size * TAIL - TAIL_SPACE - up) / TALL_LETTER
      : Infinity;
  const title: Line[] = [];

  if (intro)
    title.push(line(intro, sizes.intro.size * unit, base - sizes.intro.up * unit, 'onAccent'));
  if (short) {
    const { size: largest, up } = SHORT.giant;
    const start = giantWidth(first) + WORD_GAP; // of the second word
    const size = Math.min(
      Math.min(largest, belowTail(up)) * unit,
      room / (start + giantWidth(second)),
    );
    const y = base - up * unit;
    title.push(
      line(first, size, y, 'onAccent'),
      line(second, size, y - start * size * SLOPE, 'primary', TEXT_MARGIN + start * size),
    );
  } else {
    const fit = (word: string, { size, up }: { size: number; up: number }) =>
      [word, Math.min(size * unit, room / giantWidth(word)), base - up * unit] as const;
    title.push(
      line(
        ...fit(first, { ...TALL.first, size: Math.min(TALL.first.size, belowTail(TALL.first.up)) }),
        'onAccent',
      ),
      line(...fit(second, TALL.second), 'primary'),
    );
  }

  const textSize = sizes.text * unit * Math.min(fontScale, TEXT_GROWTH);
  // In the short layout the cards stand beside the text too.
  const fitted = short ? Math.min(textSize, room / giantWidth(words.text)) : textSize;
  return { title, text: line(words.text, fitted, base, 'onAccent') };
}
