// What can lie on the corner of the violet card: the won card, "all yours", or a card face down.
import { useRef, type ReactNode } from 'react';
import { View, type HostInstance } from 'react-native';

import type { ServerCard } from '@/api/types';
import { CARD_RATIO } from '@/components/BlankCard';
import { CORNER, WAITING_BACK, type CardBackVariant } from '@/components/CardBack';
import { CardFrame, FrameBack, frameSizes } from '@/components/CardFrame';
import { CardImage } from '@/components/CardImage';
import { PressableScale } from '@/components/PressableScale';
import { ThickCard } from '@/components/ThickCard';
import { openCard } from '@/features/collection/openCard';
import { RARITIES, useTheme } from '@/theme';
import { formatCardName } from '@/utils/format';

import { CORNER_TILT } from './doneLayout';
import { openBinder } from './openBinder';

const noStyle = () => undefined;

export function WonCorner({ card, width }: { card: ServerCard; width: number }) {
  const spot = useRef<HostInstance>(null);
  const colors = RARITIES[card.rarity];
  const { photoWidth, margin, height } = frameSizes(width);
  const name = formatCardName(card.cardName);

  // The same flight as from a tile of the binder.
  const open = () =>
    openCard({ ...card, name, owned: true }, spot.current, { width, photoWidth, photoTop: margin }, CORNER_TILT);

  return (
    <View ref={spot} collapsable={false}>
      <PressableScale
        testID="see-todays-card"
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${card.rarity}. Today's card. Opens the card.`}
        style={noStyle}
      >
        <Lying width={width} height={height}>
          <CardFrame width={width} colors={colors}>
            <CardImage card={card} width={photoWidth} decorative fallback={<FrameBack width={width} back={colors.back} />} />
          </CardFrame>
        </Lying>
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

function DrawnCard({ width, back }: { width: number; back: CardBackVariant }) {
  return (
    <Lying width={width} height={width / CARD_RATIO}>
      <ThickCard width={width} back={back} shadow={false} />
    </Lying>
  );
}

// Tilted, with a shadow darker than that of other cards, because this one lies on violet. The tilt is here
// and not around the button: openCard measures the button, and that must be straight.
function Lying({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  const theme = useTheme();

  return (
    <View style={{ transform: [{ rotate: `${CORNER_TILT}deg` }] }}>
      <View
        style={{
          position: 'absolute',
          top: width * 0.05,
          width,
          height,
          borderRadius: width * CORNER,
          boxShadow: `0px ${width * 0.11}px ${width * 0.2}px ${theme.deepShadow}`,
        }}
      />
      {children}
    </View>
  );
}
