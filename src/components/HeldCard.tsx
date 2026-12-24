import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Rarity } from '@/api/contract';
import type { ServerCard } from '@/api/types';
import { EMPTY_CARD, RARITIES } from '@/theme';

import { CardFrame, frameSizes } from './CardFrame';
import { CardImage } from './CardImage';

type Props = {
  card: ServerCard;
  width: number;
  rarity?: Rarity; // Without it the holder is plain, because the rarity is not known yet.
  shadow?: boolean;
  children?: ReactNode; // on top of the photo
};

// The photo of a real card on a thick card, for the challenge and the reveal.
export function HeldCard({ card, width, rarity, shadow = true, children }: Props) {
  return (
    <CardFrame width={width} colors={rarity ? RARITIES[rarity] : EMPTY_CARD} shadow={shadow} fades>
      <View>
        <CardImage card={card} width={frameSizes(width).photoWidth} size="large" />
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {children}
        </View>
      </View>
    </CardFrame>
  );
}
