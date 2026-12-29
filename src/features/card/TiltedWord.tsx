import type { ReactNode } from 'react';
import { View } from 'react-native';

import { BigWord } from '@/components/CardBack';
import { POSTER_TILT } from '@/features/daily/posterLayout';
import type { ColorName } from '@/theme';

type Word = { text: string; size: number; color: ColorName };
type NoWord = { text?: undefined; size?: undefined; color?: undefined }; // only `children`

type Props = (Word | NoWord) & {
  x: number; // its left end, on the line it stands on
  y: number;
  children?: ReactNode; // moves and tilts with the word, from the same point
};

// A giant word on a poster of this page, tilted like the poster. A plain view: PosterWords on Today are
// animated views, and those stay in memory for a while after the page is closed.
export function TiltedWord({ x, y, children, ...word }: Props) {
  return (
    <View
      style={{
        position: 'absolute',
        left: x,
        top: y,
        right: 0,
        height: 0,
        transformOrigin: 'left',
        transform: [{ rotate: `${POSTER_TILT}deg` }],
      }}
    >
      {word.text === undefined ? null : <BigWord {...word} left={0} baseline={0} />}
      {children}
    </View>
  );
}
