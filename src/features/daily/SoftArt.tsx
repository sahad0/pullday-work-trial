import { useWindowDimensions } from 'react-native';

import { EmptyCard } from './EmptyCard';
import { PosterSheet } from './PosterSheet';
import { pairPlaces, pullLayout } from './pullLayout';
import { SoftBars } from './SoftBars';

// The yellow poster without its colours, its words and its cards. `height` is the room it stands in.
export function SoftArt({ height }: { height: number }) {
  const { width } = useWindowDimensions();
  const layout = pullLayout(width, height);

  return (
    <>
      <PosterSheet color="soft" edge={layout.edge} height={height} />
      <SoftBars layout={layout} color="background" />
      <EmptyCard {...pairPlaces(layout)[1]} screenWidth={width} />
    </>
  );
}
