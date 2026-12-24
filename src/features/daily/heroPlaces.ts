import { CARD_RATIO } from '@/components/BlankCard';
import { DESIGN_WIDTH } from '@/utils/scale';

const CARD_WIDTH = 166;

// x is the distance of the card's middle from the middle of the screen, y is its top.
// The last card is in front.
const CARDS = [
  { back: 'sparkle', x: 84, y: 73, angle: 11 },
  { back: 'gold', x: -72, y: 63, angle: -8 },
] as const;

// The two cards of Today, on a screen of this width.
export function heroPlaces(screenWidth: number) {
  const unit = screenWidth / DESIGN_WIDTH;
  const width = CARD_WIDTH * unit;
  return CARDS.map(({ back, x, y, angle }) => ({ back, angle, width, x: x * unit, y: y * unit }));
}

// The middle of each card on the screen, when the art starts at `artTop`. For the flight from signing in.
export function heroMiddles(screenWidth: number, artTop: number) {
  return heroPlaces(screenWidth).map(({ x, y, width, angle }) => ({
    x: screenWidth / 2 + x,
    y: artTop + y + width / CARD_RATIO / 2,
    size: width,
    rotate: angle,
  }));
}
