import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Poster } from './Poster';
import type { Line } from './posterLayout';
import { PosterWords } from './PosterWords';

type CornerLayout = { edge: number; corner: { left: number; top: number; width: number } };

type Props<Layout> = {
  minHeight: number;
  layout: (screenWidth: number, height: number) => Layout;
  lines: (layout: Layout) => Line[];
  spoken: string; // all lines as one text for a screen reader
  isHeader?: boolean;
  corner: (width: number) => ReactNode; // the card that lies on the corner
};

// The violet poster: giant words, and one card on the corner.
export function CornerPoster<Layout extends CornerLayout>({
  minHeight,
  layout,
  lines,
  spoken,
  isHeader,
  corner,
}: Props<Layout>) {
  return (
    <Poster color="violet" minHeight={minHeight} layout={layout}>
      {(places) => (
        <>
          <PosterWords lines={lines(places)} spoken={spoken} isHeader={isHeader} />
          <View style={{ position: 'absolute', left: places.corner.left, top: places.corner.top }}>
            {corner(places.corner.width)}
          </View>
        </>
      )}
    </Poster>
  );
}
