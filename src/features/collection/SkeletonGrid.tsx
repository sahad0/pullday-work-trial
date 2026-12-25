import { View } from 'react-native';

import { CardFrame } from '@/components/CardFrame';
import { EMPTY_CARD, radius, useTheme } from '@/theme';

import type { TileSizes } from './tile';

const TILES = [0, 1, 2, 3, 4, 5];

// Empty places for cards. The same sizes as CardTile, so nothing jumps when the cards arrive.
export function SkeletonGrid({ sizes }: { sizes: TileSizes }) {
  const theme = useTheme();

  return (
    <View
      accessible
      accessibilityLabel="Loading your cards"
      style={{ flexDirection: 'row', flexWrap: 'wrap' }}
    >
      {TILES.map((tile) => (
        <View
          key={tile}
          style={{
            width: `${100 / sizes.columns}%`,
            height: sizes.height,
            paddingTop: sizes.frameTop,
          }}
        >
          <View
            style={{
              alignSelf: 'center',
              transform: [{ rotate: `${sizes.tilts[tile % sizes.tilts.length]}deg` }],
            }}
          >
            <CardFrame width={sizes.frameWidth} colors={EMPTY_CARD} />
          </View>
          <View
            style={{
              width: sizes.frameWidth * 0.6,
              height: sizes.nameLine * 0.7,
              marginTop: sizes.textGap + sizes.nameLine * 0.3,
              marginLeft: sizes.textSide,
              borderRadius: radius.sm,
              backgroundColor: theme.surfaceMuted,
            }}
          />
        </View>
      ))}
    </View>
  );
}
