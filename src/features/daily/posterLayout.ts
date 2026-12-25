// What every poster of Today and the streak sheet has in common. Only numbers.
import { BUTTON_HEIGHT } from '@/components/Button';
import type { ColorName } from '@/theme';
import { SMALLEST_SIZE } from '@/utils/giantText';

import { BUTTON_BELOW, TEXT_MARGIN } from './layout';

export const POSTER_TILT = -9; // of the poster and its words, in degrees
export const CORNER_TILT = 8; // of one card on its corner
export const LARGEST = 1.25; // of the design. A larger screen gets more of the poster, and not larger words.
export const SMALLEST_UNIT = 0.1; // of the design. In a very wide and low window there is no room left at all.
export const WORD_GAP = 0.2; // between two giant words on one line, as a part of the font size
export const SLOPE = Math.tan((-POSTER_TILT * Math.PI) / 180);

// One giant word. x, y is its left end, on the line it stands on.
export type Line = { text: string; size: number; x: number; y: number; color: ColorName };

export const line = (
  text: string,
  size: number,
  y: number,
  color: ColorName,
  x = TEXT_MARGIN,
): Line => ({
  text,
  size: Math.max(SMALLEST_SIZE, size),
  x: x - size * 0.03, // The letters of a giant word start a little inside.
  y,
  color,
});

// How much higher the top edge of a poster is in the middle of the screen than at the left margin.
export const edgeRise = (screenWidth: number) => (screenWidth / 2 - TEXT_MARGIN) * SLOPE;

// The top of the main button, on a poster that goes down to the tab bar.
export const buttonTop = (height: number) => height - BUTTON_BELOW - BUTTON_HEIGHT;
