import { memo, useRef } from 'react';
import { Pressable, View, type HostInstance } from 'react-native';

import { AppText } from '@/components/AppText';
import { fitText } from '@/components/FitText';
import { FramedPhoto } from '@/components/FramedPhoto';
import { RARITIES } from '@/theme';

import { openCard } from './openCard';
import { NAME_LINES, type TileSizes } from './tile';
import type { BinderCard } from './useBinder';

type Props = { card: BinderCard; sizes: TileSizes; tilt: number };

// Every prop keeps its value between renders, so memo skips the tiles that did not change.
export const CardTile = memo(function CardTile({ card, sizes, tilt }: Props) {
  const tile = useRef<HostInstance>(null);
  const { name, owned, rarity } = card;
  const { width, height, frameWidth, textSide } = sizes;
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
        <FramedPhoto card={card} owned={owned} width={frameWidth} />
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
