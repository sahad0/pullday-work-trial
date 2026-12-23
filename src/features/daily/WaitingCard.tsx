import { View } from 'react-native';

import type { Rarity } from '@/api/contract';
import { CardBack } from '@/components/CardBack';
import { PopIn } from '@/components/PopIn';
import { RARITY_EFFECTS } from '@/features/reveal/rarityEffects';

import { HeroArt } from './HeroArt';

// The new card face down, until the user reveals it.
export function WaitingCard({ rarity }: { rarity: Rarity }) {
  return (
    // A colour that no card back has.
    <HeroArt color="peach">
      {(unit) => (
        <PopIn delay={120} style={{ marginTop: 34 * unit }}>
          <View style={{ transform: [{ rotate: '-6deg' }] }}>
            <CardBack width={138 * unit} variant={RARITY_EFFECTS[rarity].back} />
          </View>
        </PopIn>
      )}
    </HeroArt>
  );
}
