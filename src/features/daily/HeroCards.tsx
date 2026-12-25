import { useWindowDimensions } from 'react-native';

import { DESIGN_WIDTH } from '@/utils/scale';

import { HeroArt } from './HeroArt';
import { TiltedCard } from './TiltedCard';

const CARD_WIDTH = 166;

// x is the distance of the card's middle from the middle of the screen, y is its top.
// The last card is in front.
const CARDS = [
  { back: 'sparkle', x: 84, y: 73, angle: 11 },
  { back: 'gold', x: -72, y: 63, angle: -8 },
] as const;

// The violet and the gold card of a pull that is half done.
export function HeroCards() {
  const unit = useWindowDimensions().width / DESIGN_WIDTH;

  return (
    <HeroArt>
      {CARDS.map(({ back, x, y, angle }, index) => (
        <TiltedCard
          key={back}
          back={back}
          width={CARD_WIDTH * unit}
          x={x * unit}
          y={y * unit}
          angle={angle}
          order={index}
        />
      ))}
    </HeroArt>
  );
}
