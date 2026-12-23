import { memo, useRef } from 'react';
import { Pressable, StyleSheet, View, type HostInstance } from 'react-native';

import { CardImage } from '@/components/CardImage';
import { FitText } from '@/components/FitText';
import { RarityBadge } from '@/components/RarityBadge';
import { cardColors, spacing, useTheme } from '@/theme';

import { openCard } from './openCard';
import { tileSizes } from './tile';
import type { BinderCard } from './useBinder';

type Props = { card: BinderCard; width: number; textHeight: number };

// Every prop keeps its value between renders, so memo skips the tiles that did not change.
export const CardTile = memo(function CardTile({ card, width, textHeight }: Props) {
  const theme = useTheme();
  const tile = useRef<HostInstance>(null);
  const { imageWidth, imageTop, artHeight, pageSide, pageRadius } = tileSizes(width);
  const { name, owned, rarity } = card;

  return (
    <Pressable
      ref={tile}
      testID={`tile-${card.id}`}
      onPress={() => openCard(card.id, tile.current, width)}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${rarity}, ${owned ? 'owned' : 'missing'}`}
      style={({ pressed }) => ({
        width,
        gap: spacing.xs,
        paddingBottom: spacing.lg,
        transform: [{ scale: pressed ? 0.96 : 1 }],
      })}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          height: artHeight,
          marginHorizontal: pageSide,
          paddingTop: imageTop,
          alignItems: 'center',
          borderRadius: pageRadius,
          backgroundColor: theme[cardColors(rarity, owned).page],
        }}
      >
        <View>
          <CardImage card={card} width={imageWidth} decorative />
          {owned ? null : (
            // A grey layer over the picture. A real greyscale filter is too slow for a long list.
            <View
              style={[
                StyleSheet.absoluteFill,
                { borderRadius: imageWidth * 0.04, backgroundColor: theme.missingVeil, opacity: 0.72 },
              ]}
            />
          )}
        </View>
        {/* From the bottom, so with a large font it grows over the picture and the tile keeps its height. */}
        <View style={{ position: 'absolute', bottom: pageSide }}>
          <RarityBadge rarity={rarity} owned={owned} />
        </View>
      </View>
      <View style={{ height: textHeight, paddingHorizontal: pageSide * 2 }}>
        <FitText variant="label" width={width - pageSide * 4} numberOfLines={2}>
          {name}
        </FitText>
      </View>
    </Pressable>
  );
});
