// Where everything on the violet poster of a finished day goes. Only numbers, measured on the design.
// Every y counts from the bottom of the streak line.
import { giantWidth } from '@/utils/giantText';
import { scale } from '@/utils/scale';

import { TEXT_MARGIN } from './layout';
import { nextPullWords } from './nextPull';
import { edgeRise, line, SLOPE, WORD_GAP, type Line } from './posterLayout';

export const MIN_HEIGHT = scale(270); // Below this Today scrolls.
export const WON_CARD = 148; // the width of the won card on a normal screen

// `edge` is the top edge of the poster in the middle of the screen. The rest is the card on its corner:
// its top, its width, and its middle, counted from the right margin.
const PLACES = {
  normal: { edge: 94, top: 50, width: WON_CARD, middle: 62 },
  narrow: { edge: 94, top: 50, width: 118, middle: 50 },
  short: { edge: 64, top: 14, width: 74, middle: 36 },
};
const NARROW = 400; // screens below this width
const FULL_WORDS = 308; // the height of the three giant lines at full size
const SMALLEST = 0.5; // Smaller than this, the number and "hours" share a line.

export type DoneLayout = ReturnType<typeof doneLayout>;

// The words stay above `floor`: the top of the button.
export function doneLayout(screenWidth: number, floor: number) {
  // Where the left margin meets the poster, with a little space.
  const top = (edge: number) => scale(edge + 14) + edgeRise(screenWidth);

  const normalBase = floor - scale(44);
  const short = normalBase - top(PLACES.normal.edge) < scale(FULL_WORDS) * SMALLEST;
  const place = PLACES[short ? 'short' : screenWidth < NARROW ? 'narrow' : 'normal'];
  const base = short ? floor - scale(20) : normalBase; // the lowest line of the words
  const width = scale(place.width);

  return {
    short,
    screenWidth,
    edge: scale(place.edge),
    base,
    room: Math.max(0, base - top(place.edge)), // for the words
    corner: {
      left: screenWidth - TEXT_MARGIN - scale(place.middle) - width / 2,
      top: scale(place.top),
      width,
    },
  };
}

// The largest size at which a word stays clear of the card on the corner: it ends beside that card, or stands
// below it.
function clearSize(text: string, y: number, { left, top, width }: DoneLayout['corner']) {
  const room = left - TEXT_MARGIN;
  const beside = (room - scale(12) - width * 0.12) / giantWidth(text); // Tilted, it comes a little to the left.
  const below = (y - room * SLOPE - top - width * 1.7 - scale(6)) / 0.75;
  return Math.max(beside, below);
}

// "next pull in 8 hours". What does not fit gets smaller.
export function nextPullLines(layout: DoneLayout, hours: number): Line[] {
  const { intro, giant, unit } = nextPullWords(hours);
  return unit ? numberLines(layout, intro, giant, unit) : wordLines(layout, intro, giant);
}

// "next pull" and one giant word.
function wordLines(
  { screenWidth, base, room, corner }: DoneLayout,
  intro: string,
  giant: string,
): Line[] {
  const widest = ((screenWidth - TEXT_MARGIN * 2) * 0.84) / giantWidth(giant);
  const fit = Math.min(1, room / scale(134));
  const y = base - scale(6) * fit;
  const size = Math.min(scale(123) * fit, widest * fit, clearSize(giant, y, corner));
  return [
    line(intro, scale(40) * fit, y - size * 0.62 - scale(22) * fit, 'textOnPrimary'),
    line(giant, size, y, 'accent'),
  ];
}

// A giant number between two lines: "next pull in", "8", "hours".
export function numberLines(
  { short, base, room, corner }: DoneLayout,
  intro: string,
  giant: string,
  unit: string,
): Line[] {
  if (short) {
    const fit = Math.min(1, room / scale(76));
    const beside = (corner.left - TEXT_MARGIN) / (giantWidth(giant) + WORD_GAP + giantWidth(unit)); // for a long number
    const size = Math.min(scale(giant.length > 1 ? 53 : 66) * fit, beside);
    const numberWidth = (giantWidth(giant) + WORD_GAP) * size;
    return [
      line(intro, scale(21) * fit, base - size * 0.7 - scale(12) * fit, 'textOnPrimary'),
      line(giant, size, base, 'accent'),
      line(unit, size, base - numberWidth * SLOPE, 'textOnPrimary', TEXT_MARGIN + numberWidth),
    ];
  }

  const fit = Math.min(1, room / scale(FULL_WORDS));
  const unitSize = scale(98) * fit;
  const numberY = base - unitSize - scale(6) * fit;
  // More digits are smaller, to stay clear of the card on the corner.
  const beside = corner.left - TEXT_MARGIN - scale(34);
  const size = Math.min(scale(226) * fit, beside / giantWidth(giant));
  return [
    line(
      intro,
      scale(29) * Math.max(fit, 0.8),
      numberY - size * 0.7 - scale(27) * fit,
      'textOnPrimary',
    ),
    line(giant, size, numberY - size * 0.1 * SLOPE, 'accent', TEXT_MARGIN + size * 0.1),
    line(unit, unitSize, base, 'textOnPrimary'),
  ];
}
