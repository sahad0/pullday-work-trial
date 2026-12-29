import { useRef } from 'react';
import { Pressable, View, type HostInstance } from 'react-native';

import type { ServerSetCard } from '@/api/types';
import { AppText } from '@/components/AppText';
import { frameSizes } from '@/components/CardFrame';
import { FramedPhoto } from '@/components/FramedPhoto';
import { openCard } from '@/features/collection/openCard';
import { RARITIES } from '@/theme';
import { formatCardName, formatCount, formatPrice } from '@/utils/format';

const WIDTH = 128; // for a screen DESIGN_WIDTH wide
const LINES = 2; // the room for the name

type Props = {
  card: ServerSetCard;
  owned: boolean;
  isThisCard: boolean; // Its page is open already.
  tilt: number;
  unit: number;
};

// One card of the set. A tap opens its page, with the same flight as from the binder.
export function SetCard({ card, owned, isThisCard, tilt, unit }: Props) {
  const spot = useRef<HostInstance>(null);
  const width = WIDTH * unit;
  const { photoWidth, margin, height, depth } = frameSizes(width);
  const name = formatCardName(card.cardName);
  const { label } = RARITIES[card.rarity];
  const copies = `${formatCount(card.population)} ${card.population === 1 ? 'copy' : 'copies'}`;

  const open = () =>
    openCard({ ...card, name, owned }, spot.current, { width, photoWidth, photoTop: margin }, tilt);

  return (
    <Pressable
      ref={spot}
      testID={`set-card-${card.id}`}
      disabled={isThisCard}
      onPress={open}
      accessibilityRole={isThisCard ? undefined : 'button'}
      accessibilityLabel={[
        isThisCard ? `${name}, this card` : name,
        label,
        formatPrice(card.priceCents),
        copies,
        owned ? 'owned' : 'missing',
      ].join(', ')}
      style={({ pressed }) => ({ width, transform: [{ scale: pressed ? 0.96 : 1 }] })}
    >
      <View style={{ height: height + depth, transform: [{ rotate: `${tilt}deg` }] }}>
        <FramedPhoto card={card} owned={owned} width={width} />
      </View>
      <View style={{ minHeight: 44 * unit, marginTop: 10 * unit }}>
        <AppText variant="label" weight="extraBold" numberOfLines={LINES}>
          {name}
        </AppText>
      </View>
      <AppText variant="label" weight="medium" color="textSecondary">
        {label}
      </AppText>
      <AppText variant="label">{formatPrice(card.priceCents)}</AppText>
      <AppText variant="label" weight="medium" color="textSecondary">
        {copies}
      </AppText>
    </Pressable>
  );
}
