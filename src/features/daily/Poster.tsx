import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { useLanding } from './landing';
import { PosterSheet, type PosterColor } from './PosterSheet';
import { SlideUp } from './SlideUp';
import { SoftArt } from './SoftArt';
import { useMeasuredHeight } from './useMeasuredHeight';

type Props<Layout> = {
  color: PosterColor;
  minHeight: number;
  layout: (screenWidth: number, height: number) => Layout; // where everything goes
  still?: boolean; // It is already in its place, so it does not slide up.
  children: (layout: Layout) => ReactNode;
};

// The huge tilted card in the lower half of the screen. It fills the room that is left, and slides up with
// everything on it.
export function Poster<Layout extends { edge: number }>({
  color,
  minHeight,
  layout,
  still = false,
  children,
}: Props<Layout>) {
  const { width } = useWindowDimensions();
  const [ref, height, onLayout] = useMeasuredHeight();
  // The soft poster has the shape of the yellow one, so it is only below that one.
  const isAfterSoft = useLanding()?.isAfterSoft && color === 'yellow';
  const places = layout(width, height);

  return (
    <View ref={ref} onLayout={onLayout} style={{ flex: 1, minHeight, overflow: 'hidden' }}>
      {height > 0 ? (
        <>
          {isAfterSoft && !still ? <SoftArt height={height} /> : null}
          <SlideUp distance={height} still={still}>
            <PosterSheet color={color} edge={places.edge} height={height} />
            {children(places)}
          </SlideUp>
        </>
      ) : null}
    </View>
  );
}
