// The size of the three small filter words. Only numbers.
import { MIN_TOUCH, spacing } from '@/theme';
import { fitLine } from '@/utils/giantText';

import { GRID_SIDE, HEADER_SIDE } from './tile';

const LARGEST = 22;
export const GAP = 8; // on both sides of a word, for the finger
const BUTTONS = 2; // sort and search, on the right
// A solid circle looks closer to the edge of the screen than a word with the same margin, so it gets more.
export const SEARCH_INSET = spacing.sm;

// The largest font size at which the words fit beside the buttons.
export function compactSize(screenWidth: number) {
  const room =
    screenWidth - (GRID_SIDE + HEADER_SIDE) * 2 - MIN_TOUCH * BUTTONS - SEARCH_INSET + GAP;
  // "all" is narrower than a finger, so it gets the smallest touch size and the other two share the rest.
  return fitLine('owned' + 'missing', LARGEST, (room - MIN_TOUCH - GAP * 4) * 0.96);
}
