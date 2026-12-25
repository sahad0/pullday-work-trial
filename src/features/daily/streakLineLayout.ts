// Where everything on the small streak line goes: the flame, the number and the week. Only numbers.
import { formatCount } from '@/utils/format';
import { DIGIT_HEIGHT, fitLine } from '@/utils/giantText';
import { scale } from '@/utils/scale';

import { TEXT_MARGIN } from './layout';

export const HEIGHT = scale(78);
export const FLAME = scale(56);
export const WEEK = scale(174); // the width of the seven days
const NUMBER = { left: TEXT_MARGIN + FLAME + scale(8), size: scale(80) };
const SMALLEST = scale(24); // Smaller than this, a number of one or two digits also stands above the week.
const ABOVE = { size: scale(46), top: scale(6), gap: scale(12) }; // a number above the seven days

// `ground` is the line the number stands on. `week` is the place of the seven days when they are below it.
export function streakLineLayout(screenWidth: number, streak: number) {
  const text = formatCount(streak);
  const room = screenWidth - NUMBER.left - TEXT_MARGIN;
  const fitBeside = (number: string) => fitLine(number, NUMBER.size, room - WEEK - scale(12));
  // Only the count of digits decides. Otherwise 1,111 and 1,112 could stand in different places.
  const isAbove = fitBeside(text.replace(/\d/g, '0')) < (text.length > 2 ? ABOVE.size : SMALLEST);
  const size = isAbove ? fitLine(text, ABOVE.size, room) : fitBeside(text);
  const ground = isAbove ? ABOVE.top + DIGIT_HEIGHT * size : HEIGHT;

  return {
    text,
    size,
    isAbove,
    left: NUMBER.left,
    ground,
    // In a narrow window the week starts further to the left.
    week: {
      left: Math.min(NUMBER.left, screenWidth - TEXT_MARGIN - WEEK),
      top: ground + ABOVE.gap,
    },
  };
}
