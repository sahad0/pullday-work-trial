import { useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { PopIn, POP_STEP_MS } from '@/components/PopIn';
import { radius, useTheme, type ColorName } from '@/theme';

import { MISSED } from './missed';
import type { DayStatus } from './week';

// Parts of the width of the key.
const KEY = { height: 1.07, edge: 0.11, corner: 0.25, letter: 0.53, frame: 0.08, dashes: 0.05 };
const STRIKE = { width: 0.62, height: 0.075 };
const LETTER_LINE = 1.25; // as a part of the font size. Low enough to fit inside the frame of a key.
const LETTER_GROWTH = 1.25; // at most. Then a "W" is 0.71 of the key wide, and a frame leaves 0.84.

type Look = {
  face?: ColorName;
  edge?: ColorName; // the dark side of a thick key. Without it the key is flat.
  frame?: ColorName;
  letter: ColorName;
};

const LOOKS: Record<DayStatus | 'todayDone', Look> = {
  done: { face: 'primary', edge: 'primaryEdge', letter: 'textOnPrimary' },
  todayDone: { face: 'accent', edge: 'accentEdge', letter: 'onAccent' },
  today: { face: 'accentSoft', edge: 'primary', frame: 'primary', letter: 'primary' },
  missed: { frame: MISSED.color, letter: MISSED.color },
  empty: { face: 'surfaceMuted', letter: 'textSecondary' },
};

export const keyHeight = (width: number) => width * (KEY.height + KEY.edge);
export const keyCorner = (width: number) => width * KEY.corner;

type Props = { letter: string; status: DayStatus; isToday: boolean; order: number; width: number };

// One day of the week row, with its letter on it. `order` makes the days pop in one by one.
export function DayKey({ letter, status, isToday, order, width }: Props) {
  const theme = useTheme();
  const { fontScale } = useWindowDimensions();
  const look = LOOKS[status === 'done' && isToday ? 'todayDone' : status];
  const missed = status === 'missed';
  // Not with maxFontSizeMultiplier: on Android the line still grows with the whole font size of the phone, gets
  // higher than the key, and pushes the letter down.
  const fontSize = width * KEY.letter * Math.min(fontScale, LETTER_GROWTH);
  const shape = {
    height: width * KEY.height,
    borderRadius: keyCorner(width),
    borderCurve: 'continuous',
  } as const;
  const edge = width * KEY.edge;

  return (
    <PopIn delay={order * POP_STEP_MS} style={{ width, height: keyHeight(width) }}>
      {look.edge ? (
        <View
          style={{
            ...shape,
            position: 'absolute',
            top: edge,
            left: 0,
            right: 0,
            backgroundColor: theme[look.edge],
          }}
        />
      ) : null}
      <View
        style={{
          ...shape,
          marginTop: look.edge ? 0 : edge, // A flat key lies on the ground.
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: look.frame ? width * (missed ? KEY.dashes : KEY.frame) : 0,
          borderStyle: missed ? MISSED.border : 'solid',
          borderColor: look.frame && theme[look.frame],
          backgroundColor: look.face && theme[look.face],
        }}
      >
        <AppText
          weight="extraBold"
          color={look.letter}
          allowFontScaling={false}
          style={{ fontSize, lineHeight: fontSize * LETTER_LINE }}
        >
          {letter}
        </AppText>
        {missed ? (
          <View
            style={{
              position: 'absolute',
              width: width * STRIKE.width,
              height: width * STRIKE.height,
              borderRadius: radius.full,
              backgroundColor: theme[look.letter],
              transform: [{ rotate: '-32deg' }],
            }}
          />
        ) : null}
      </View>
    </PopIn>
  );
}
