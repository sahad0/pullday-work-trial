import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme, type CardSkin } from '@/theme';

import { CARD_RATIO } from './BlankCard';
import { CardBack, LINE } from './CardBack';
import { LogoMark } from './Logo';
import { cardShadow, EDGE } from './ThickCard';

const PHOTO = 0.9; // the width of the photo, as a part of the frame

// Everything about a frame follows its width.
export function frameSizes(width: number) {
  const photoWidth = width * PHOTO;
  const margin = (width - photoWidth) / 2;
  return {
    photoWidth,
    margin,
    height: photoWidth / CARD_RATIO + margin * 2,
    depth: width * EDGE,
    corner: width * 0.075,
  };
}

export const frameWidthFor = (photoWidth: number) => photoWidth / PHOTO;

type Props = {
  width: number;
  colors: Pick<CardSkin, 'face' | 'edge' | 'line'>;
  shadow?: boolean; // Not in a long list, where it is too slow.
  fades?: boolean; // It can be half see-through, so its dark side is behind the whole card.
  children?: ReactNode; // the photo
};

// A thick card in the colour of a rarity, with a photo on it.
export function CardFrame({ width, colors, shadow = false, fades = shadow, children }: Props) {
  const theme = useTheme();
  const { height, depth, margin, corner } = frameSizes(width);
  const line = LINE * width;

  return (
    <View style={{ width, height }}>
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            top: fades ? depth : height / 2,
            bottom: -depth,
            borderRadius: corner,
            backgroundColor: theme[colors.edge],
            boxShadow: shadow ? cardShadow(width, theme.softShadow) : undefined,
          },
        ]}
      />
      <View
        style={{
          flex: 1,
          padding: margin - line,
          borderWidth: line,
          borderColor: theme[colors.line],
          borderRadius: corner,
          backgroundColor: theme[colors.face],
        }}
      >
        {children}
      </View>
    </View>
  );
}

// In place of a photo that did not load: the drawn card, over the whole frame. A card the user does not have
// has no drawn card, so it gets our logo. The layer over a missing card makes it pale, so it starts dark.
export function FrameBack({ width, back }: { width: number; back: CardSkin['back'] }) {
  const { height, margin, corner } = frameSizes(width);

  return (
    <View
      style={{
        position: 'absolute',
        left: -margin,
        top: -margin,
        width,
        height,
        alignItems: 'center',
        justifyContent: back ? 'flex-start' : 'center',
        overflow: 'hidden',
        borderRadius: corner,
      }}
    >
      {back ? (
        <CardBack width={width} variant={back} />
      ) : (
        <LogoMark width={width * 0.5} color="textPrimary" />
      )}
    </View>
  );
}
