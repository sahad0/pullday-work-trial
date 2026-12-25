import { memo, useRef } from 'react';
import { Pressable, StyleSheet, View, type HostInstance } from 'react-native';

import { AppText } from '@/components/AppText';
import { PHOTO_CORNER } from '@/components/BlankCard';
import { CardFrame, FrameBack } from '@/components/CardFrame';
import { CardImage } from '@/components/CardImage';
import { fitText } from '@/components/FitText';
import { cardColors, MISSING_VEIL, RARITIES, useTheme } from '@/theme';

import { openCard } from './openCard';
import { NAME_LINES, type TileSizes } from './tile';
import type { BinderCard } from './useBinder';

type Props = { card: BinderCard; sizes: TileSizes; tilt: number };

// Every prop keeps its value between renders, so memo skips the tiles that did not change.
export const CardTile = memo(function CardTile({ card, sizes, tilt }: Props) {
  const theme = useTheme();
  const tile = useRef<HostInstance>(null);
  const { name, owned, rarity } = card;
  const colors = cardColors(rarity, owned);
  const { width, height, frameWidth, photoWidth, textSide } = sizes;
  const fitted = fitText(name, (width - textSide * 2) * 0.97, sizes.nameSize, NAME_LINES);

  return (
    <Pressable
      ref={tile}
      testID={`tile-${card.id}`}
      onPress={() => openCard(card, tile.current, sizes, tilt)}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${rarity}, ${owned ? 'owned' : 'missing'}`}
      style={({ pressed }) => ({
        width,
        height,
        paddingTop: sizes.frameTop,
        transform: [{ scale: pressed ? 0.96 : 1 }],
      })}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ alignSelf: 'center', transform: tilt ? [{ rotate: `${tilt}deg` }] : undefined }}
      >
        <CardFrame width={frameWidth} colors={colors}>
          <CardImage
            card={card}
            width={photoWidth}
            decorative
            fallback={<FrameBack width={frameWidth} back={colors.back} />}
          />
          {owned ? null : (
            // A layer over the picture. A real greyscale filter is too slow for a long list.
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: theme[colors.face],
                  opacity: MISSING_VEIL,
                  borderRadius: photoWidth * PHOTO_CORNER,
                },
              ]}
            />
          )}
        </CardFrame>
      </View>
      {/* tileSizes already made both texts follow the font size of the phone. With font scaling they would grow twice. */}
      <AppText
        weight="extraBold"
        allowFontScaling={false}
        numberOfLines={NAME_LINES}
        style={{
          marginTop: sizes.textGap,
          marginHorizontal: textSide,
          fontSize: fitted.size,
          lineHeight: sizes.nameLine,
          letterSpacing: -0.2,
        }}
      >
        {fitted.text}
      </AppText>
      <AppText
        color="textSecondary"
        allowFontScaling={false}
        style={{
          marginHorizontal: textSide,
          fontSize: sizes.raritySize,
          lineHeight: sizes.rarityLine,
        }}
      >
        {RARITIES[rarity].label}
      </AppText>
    </Pressable>
  );
});
