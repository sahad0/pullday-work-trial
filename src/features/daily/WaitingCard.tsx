import { View } from 'react-native';

import { CardBack, WAITING_BACK } from '@/components/CardBack';
import { PopIn } from '@/components/PopIn';

import { HeroArt } from './HeroArt';
import { WAITING_CARD } from './layout';

// The new card face down, until the user reveals it.
export function WaitingCard() {
  return (
    // A colour that no card back has.
    <HeroArt color="peach">
      {(unit) => (
        <PopIn delay={120} style={{ marginTop: 34 * unit }}>
          <View style={{ transform: [{ rotate: '-6deg' }] }}>
            <CardBack width={WAITING_CARD * unit} variant={WAITING_BACK} />
          </View>
        </PopIn>
      )}
    </HeroArt>
  );
}
