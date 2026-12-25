// What can lie on the corner of a poster: the won card, "all yours", or a card face down. See also BestCorner.
import { useRef } from 'react';
import { View, type HostInstance } from 'react-native';

import type { ServerCard } from '@/api/types';
import { WAITING_BACK } from '@/components/CardBack';
import { CardFrame, FrameBack, frameSizes } from '@/components/CardFrame';
import { CardImage } from '@/components/CardImage';
import { PressableScale } from '@/components/PressableScale';
import { openCard } from '@/features/collection/openCard';
import { RARITIES } from '@/theme';
import { formatCardName } from '@/utils/format';

import { DrawnCard } from './DrawnCard';
import { LyingCard } from './LyingCard';
import { openBinder } from './openBinder';
import { CORNER_TILT } from './posterLayout';

const noStyle = () => undefined;

export function WonCorner({ card, width }: { card: ServerCard; width: number }) {
  const spot = useRef<HostInstance>(null);
  const colors = RARITIES[card.rarity];
  const { photoWidth, margin, height } = frameSizes(width);
  const name = formatCardName(card.cardName);

  // The same flight as from a tile of the binder.
  const open = () =>
    openCard(
      { ...card, name, owned: true },
      spot.current,
      { width, photoWidth, photoTop: margin },
      CORNER_TILT,
    );

  return (
    <View ref={spot} collapsable={false}>
      <PressableScale
        testID="see-todays-card"
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${card.rarity}. Today's card. Opens the card.`}
        style={noStyle}
      >
        <LyingCard width={width} height={height}>
          <CardFrame width={width} colors={colors}>
            <CardImage
              card={card}
              width={photoWidth}
              decorative
              fallback={<FrameBack width={width} back={colors.back} />}
            />
          </CardFrame>
        </LyingCard>
      </PressableScale>
    </View>
  );
}

// The user owns every card, so there was none to win.
export function AllYoursCorner({ width }: { width: number }) {
  return (
    <PressableScale
      onPress={openBinder}
      accessibilityRole="button"
      accessibilityLabel="All yours. You own every card. Opens the binder."
      style={noStyle}
    >
      <DrawnCard width={width} back="allYours" />
    </PressableScale>
  );
}

// Nobody knows this card yet, so it cannot be opened.
export function UnknownCorner({ width }: { width: number }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <DrawnCard width={width} back={WAITING_BACK} />
    </View>
  );
}
