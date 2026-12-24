import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme, type ColorName } from '@/theme';

import { backEdge, CardBack, CORNER, type CardBackVariant } from './CardBack';

export const EDGE = 0.045; // how thick a card is, as a part of its width

export const cardShadow = (width: number, color: string) => `0px ${width * 0.07}px ${width * 0.15}px ${color}`;

export type CardColor = ColorName;
// A plain card without a colour here has no dark side.
const EDGE_COLORS: Partial<Record<CardColor, ColorName>> = { primary: 'primaryEdge', accent: 'accentEdge' };

type EdgeProps = {
  width: number;
  color?: CardColor; // of the face: gives the colour of the edge
  edge?: ColorName;
  shadow?: boolean;
  children: ReactNode;
};

// The dark edge and the shadow below a card. The face of the card goes inside.
export function CardEdge({ width, color = 'border', edge = EDGE_COLORS[color] ?? color, shadow = true, children }: EdgeProps) {
  const theme = useTheme();

  return (
    <View>
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            top: EDGE * width,
            bottom: -EDGE * width,
            borderRadius: width * CORNER,
            backgroundColor: theme[edge],
            boxShadow: shadow ? cardShadow(width, theme.softShadow) : undefined,
          },
        ]}
      />
      {children}
    </View>
  );
}

// Only the shadow, for a card that moves: it can stay where it is while the card turns above it.
export function CardShadow({ width, height }: { width: number; height: number }) {
  const theme = useTheme();
  return <View style={{ width, height, top: EDGE * width, borderRadius: width * CORNER, boxShadow: cardShadow(width, theme.softShadow) }} />;
}

// A drawn card, face down. The welcome flow and the Today screen show the same ones.
export function ThickCard({ width, back, shadow }: { width: number; back: CardBackVariant; shadow?: boolean }) {
  return (
    <CardEdge width={width} edge={backEdge(back)} shadow={shadow}>
      <CardBack width={width} variant={back} />
    </CardEdge>
  );
}
