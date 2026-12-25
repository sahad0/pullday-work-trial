import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme, type ColorName } from '@/theme';

import { backEdge, CardBack, CORNER, type CardBackVariant } from './CardBack';

export const EDGE = 0.045; // how thick a card is, as a part of its width

// The shadow below a card, as parts of its width.
const SHADOW = { down: 0.07, blur: 0.15 };
export const cardShadow = (width: number, color: string) =>
  `0px ${width * SHADOW.down}px ${width * SHADOW.blur}px ${color}`;

// A moving card is kept as one picture (renderToHardwareTextureAndroid), and that is cut off at the edges of
// its view. So the view gets room for the dark edge and the shadow. A blur ends at three times its sigma, and
// sigma is half the blur. The same on all sides, so the card stays in place and turns around its middle.
export function shadowRoom(width: number) {
  const room = width * (EDGE + SHADOW.down + (3 * SHADOW.blur) / 2);
  return { margin: -room, padding: room };
}

export type CardColor = ColorName;
// A plain card without a colour here has no dark side.
const EDGE_COLORS: Partial<Record<CardColor, ColorName>> = {
  primary: 'primaryEdge',
  accent: 'accentEdge',
};

type EdgeProps = {
  width: number;
  color?: CardColor; // of the face: gives the colour of the edge
  edge?: ColorName;
  shadow?: boolean;
  children: ReactNode;
};

// The dark edge and the shadow below a card. The face of the card goes inside.
export function CardEdge({
  width,
  color = 'border',
  edge = EDGE_COLORS[color] ?? color,
  shadow = true,
  children,
}: EdgeProps) {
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
  return (
    <View
      style={{
        width,
        height,
        top: EDGE * width,
        borderRadius: width * CORNER,
        boxShadow: cardShadow(width, theme.softShadow),
      }}
    />
  );
}

// A drawn card, face down. The welcome flow and the Today screen show the same ones.
export function ThickCard({
  width,
  back,
  shadow,
}: {
  width: number;
  back: CardBackVariant;
  shadow?: boolean;
}) {
  return (
    <CardEdge width={width} edge={backEdge(back)} shadow={shadow}>
      <CardBack width={width} variant={back} />
    </CardEdge>
  );
}
