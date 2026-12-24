import { useWindowDimensions } from 'react-native';

import { HeroArt } from './HeroArt';
import { heroPlaces } from './heroPlaces';
import { TiltedCard } from './TiltedCard';

// The violet and the gold card, the same two as on the sign-in screen. `still`: they flew here from that
// screen, so they do not slide in again.
export function HeroCards({ still = false }: { still?: boolean }) {
  const { width } = useWindowDimensions();

  return (
    <HeroArt>
      {() =>
        heroPlaces(width).map((place, index) => (
          <TiltedCard key={place.back} {...place} still={still} delay={120 + index * 70} />
        ))
      }
    </HeroArt>
  );
}
