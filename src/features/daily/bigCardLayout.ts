// Where everything goes on the violet poster while the new card is still face down. Only numbers, measured on
// the design, for a screen DESIGN_WIDTH wide. Every y counts from the bottom of the streak line.
import { DESIGN_WIDTH, scale } from '@/utils/scale';

import { MIN_HEIGHT } from './doneLayout';
import { buttonTop, edgeRise, LARGEST, line, SMALLEST_UNIT, type Line } from './posterLayout';

const HEIGHT = 484; // of everything, down to the button
const EDGE = 103; // the top edge of the poster, in the middle of the screen
const CARD = { top: 20, width: 183, middle: 118 }; // `middle` is counted from the right side of the screen.
const CARD_BOTTOM = 334; // with its dark edge, and some space

// The small text of a day that is not sent. It is for reading, so it does not get smaller with the rest.
const SMALL = { size: scale(18), first: scale(33), second: scale(10), room: scale(48) };

export type BigCardLayout = ReturnType<typeof bigCardLayout>;

// `height` is the room from the streak line to the tab bar. What does not fit gets smaller, all of it together.
// `hasText`: the card also stays above the small text.
export function bigCardLayout(screenWidth: number, height: number, hasText: boolean) {
  const floor = buttonTop(Math.max(height, MIN_HEIGHT));
  // The text goes up to the right, below the card.
  const cardFloor = hasText ? floor - SMALL.room - edgeRise(screenWidth) * 1.6 : floor;
  const fitted = Math.min(
    LARGEST,
    screenWidth / DESIGN_WIDTH,
    floor / HEIGHT,
    cardFloor / CARD_BOTTOM,
  );
  const unit = Math.max(SMALLEST_UNIT, fitted);
  const top = Math.min(floor - HEIGHT * unit, cardFloor - CARD_BOTTOM * unit); // the space that is left, above it all
  const width = CARD.width * unit;

  return {
    floor,
    unit,
    edge: top + EDGE * unit,
    corner: {
      left: screenWidth - CARD.middle * unit - width / 2,
      top: top + CARD.top * unit,
      width,
    },
  };
}

export const flipLines = ({ floor, unit }: BigCardLayout): Line[] => [
  line('flip', 85 * unit, floor - 193 * unit, 'textOnPrimary'),
  line('it over', 92 * unit, floor - 38 * unit, 'accent'),
];

// "all saved." and two lines that say what happens next.
export function savedLines({ floor, unit }: BigCardLayout, first: string, second: string): Line[] {
  const y = floor - scale(66);
  return [
    line('all', 85 * unit, y - 113 * unit, 'textOnPrimary'),
    line('saved.', 64 * unit, y, 'accent'),
    line(first, SMALL.size, floor - SMALL.first, 'textOnPrimary'),
    line(second, SMALL.size, floor - SMALL.second, 'textOnPrimary'),
  ];
}
