import { HeroArt } from './HeroArt';
import { TiltedCard } from './TiltedCard';

const CARD_WIDTH = 170;

// x is the distance of the card's middle from the middle of the screen, y is its top.
// The last card is in front.
const CARDS = [
  { source: require('../../../assets/images/hero-sanji.webp'), x: 81, y: 33, angle: 10.4 },
  { source: require('../../../assets/images/hero-pikachu.webp'), x: -64, y: 28, angle: -8.4 },
];

// Two big cards, always the same two.
export function HeroCards() {
  return (
    <HeroArt>
      {(unit) =>
        CARDS.map(({ source, x, y, angle }, index) => (
          <TiltedCard
            key={index}
            source={source}
            width={CARD_WIDTH * unit}
            x={x * unit}
            y={y * unit}
            angle={angle}
            delay={120 + index * 70}
          />
        ))
      }
    </HeroArt>
  );
}
