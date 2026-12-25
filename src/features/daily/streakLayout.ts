// Where everything on the violet poster of the streak sheet goes. It is the layout of a finished day, with one
// more line of words where the button would be.
import { formatCount, formatDays } from '@/utils/format';
import { scale } from '@/utils/scale';

import { doneLayout, numberLines, type DoneLayout } from './doneLayout';
import { line } from './posterLayout';

export const POSTER_PART = 0.65; // the height of the poster, as a part of the screen
const LAST_LINE = scale(48); // the room for "in a row"

// `bottom` is the space for the navigation bar of the phone.
export const streakLayout = (screenWidth: number, height: number, bottom: number) =>
  doneLayout(screenWidth, height - bottom - LAST_LINE);

// "right now 12 days in a row"
export function streakLines(layout: DoneLayout, streak: number) {
  const lines = numberLines(layout, 'right now', formatCount(streak), formatDays(streak));
  const { size } = lines[lines.length - 1]; // of "days"
  return [...lines, line('in a row', size * 0.47, layout.base + size * 0.64, 'textOnPrimary')];
}
