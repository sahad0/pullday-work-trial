// Where everything on the first screen of the page of a card goes, and where the posters below it start. Only
// numbers.
import { frameSizes } from '@/components/CardFrame';
import { MIN_TOUCH, typography } from '@/theme';
import { fitGiant, GIANT_DOT, SMALLEST_SIZE } from '@/utils/giantText';
import { DESIGN_WIDTH } from '@/utils/scale';

import { factsHeight } from './CardFacts';
import { DOT_GAP, LINE_STEP } from './GiantName';

const NAME_SIZES = [100, 84, 60]; // the largest size on one, two and three lines
// What stays free below the words, so the first poster looks in from below. A card the user does not have has
// no line of text there, and the button of the daily pull instead.
const PEEK = { owned: 70, missing: 107 };
const BODY_UP = 24; // The first poster starts this far above the end of the rarity: its top is a slope.

type Window = {
  screenWidth: number;
  screenHeight: number;
  insets: { top: number; bottom: number };
  fontScale: number;
};

export type CardLayout = ReturnType<typeof cardLayout>;

// The name, the facts and the words get their room first, and the card takes what is left. So the place of the
// card is known before anything is drawn, and it can fly there.
export function cardLayout(
  name: string,
  missing: boolean, // The user does not have this card.
  { screenWidth, screenHeight, insets, fontScale }: Window,
) {
  const unit = screenWidth / DESIGN_WIDTH;

  const sizes = NAME_SIZES.map((size) => size * unit);
  const { lines, size } = fitGiant(name, screenWidth - 36 * unit, sizes, GIANT_DOT.width + DOT_GAP);
  const stageTop = insets.top + MIN_TOUCH;
  // A short name of one line keeps the same place, whatever its size.
  const baseline = stageTop + (lines.length === 1 ? 96 * unit : 0.86 * size);
  const nameBottom = baseline + (lines.length - 1) * LINE_STEP * size + 0.24 * size;
  const factsTop = nameBottom + 10 * unit;
  const factsBottom = factsTop + factsHeight(fontScale);

  const rarityHeight = 72 * unit;
  const noteHeight = typography.large.lineHeight * Math.min(fontScale, typography.large.maxScale);
  const belowWords = missing ? PEEK.missing * unit : PEEK.owned * unit + noteHeight;
  const wordsTop = screenHeight - insets.bottom - belowWords - rarityHeight;

  // In a very short window this is below 0.
  const room = wordsTop - factsBottom - 30 * unit;
  const whole = frameSizes(1);
  const frameWidth = Math.max(
    SMALLEST_SIZE,
    Math.min(296 * unit, room / (whole.height + whole.depth)),
  );
  const { height, margin, photoWidth } = frameSizes(frameWidth);

  return {
    unit,
    fontScale,
    screenWidth,
    nameBottom,
    factsTop,
    name: { lines, size, baseline },
    photo: {
      x: (screenWidth - frameWidth) / 2 + margin,
      y: (factsBottom + wordsTop - height) / 2 + margin,
      width: photoWidth,
    },
    words: { top: wordsTop, rarityHeight },
    bodyTop: wordsTop + rarityHeight - BODY_UP * unit,
  };
}
