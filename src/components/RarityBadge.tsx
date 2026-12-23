import { View } from 'react-native';

import type { Rarity } from '@/api/contract';
import { cardColors, RARITIES, useTheme } from '@/theme';
import { scale } from '@/utils/scale';

import { AppText } from './AppText';

const MAX_FONT_SCALE = 1.25; // Larger, "Common" is wider than a tile on a small phone.

type Props = { rarity: Rarity; owned: boolean };

// The name of the rarity in a small coloured box. Grey for a card the user does not have.
export function RarityBadge({ rarity, owned }: Props) {
  const theme = useTheme();
  const { badge, badgeText } = cardColors(rarity, owned);

  return (
    <View style={{ paddingHorizontal: scale(8), borderRadius: scale(6), backgroundColor: theme[badge] }}>
      <AppText
        variant="caption"
        weight="bold"
        color={badgeText}
        numberOfLines={1}
        maxFontSizeMultiplier={MAX_FONT_SCALE}
      >
        {RARITIES[rarity].label}
      </AppText>
    </View>
  );
}
