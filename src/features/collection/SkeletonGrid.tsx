import { View } from 'react-native';

import { CARD_RATIO } from '@/components/BlankCard';
import { radius, spacing, useTheme } from '@/theme';
import { scale } from '@/utils/scale';

import { COLUMNS, tileSizes } from './tile';

const ROWS = [0, 1, 2];
const COLUMN_INDEXES = Array.from({ length: COLUMNS }, (_, column) => column);

// The same sizes as CardTile, so nothing jumps when the cards arrive.
export function SkeletonGrid({ tileWidth }: { tileWidth: number }) {
  return (
    <View accessible accessibilityLabel="Loading your cards">
      {ROWS.map((row) => (
        <View key={row} style={{ flexDirection: 'row' }}>
          {COLUMN_INDEXES.map((column) => (
            <SkeletonTile key={column} width={tileWidth} />
          ))}
        </View>
      ))}
    </View>
  );
}

function SkeletonTile({ width }: { width: number }) {
  const theme = useTheme();
  const { imageWidth, imageTop, artHeight, pageSide, pageRadius } = tileSizes(width);
  const bar = {
    height: scale(12),
    marginLeft: pageSide * 2,
    borderRadius: radius.sm,
    backgroundColor: theme.surfaceMuted,
  };

  return (
    <View style={{ width, gap: spacing.sm, paddingBottom: spacing.xl }}>
      <View
        style={{
          height: artHeight,
          marginHorizontal: pageSide,
          paddingTop: imageTop,
          alignItems: 'center',
          borderRadius: pageRadius,
          backgroundColor: theme.missingPage,
        }}
      >
        <View
          style={{
            width: imageWidth,
            aspectRatio: CARD_RATIO,
            borderRadius: imageWidth * 0.04,
            backgroundColor: theme.missingVeil,
            opacity: 0.6,
          }}
        />
      </View>
      <View style={[bar, { width: '55%' }]} />
      <View style={[bar, { width: '40%' }]} />
    </View>
  );
}
