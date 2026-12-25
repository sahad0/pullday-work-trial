import { View } from 'react-native';

import { BestCorner } from './BestCorner';
import { Poster } from './Poster';
import { PullCards } from './PullCards';
import {
  keepsakePlace,
  MIN_HEIGHT,
  pullLayout,
  type PullLayout,
  type PullWords,
} from './pullLayout';
import { PullTitle } from './PullTitle';
import { SoftBars } from './SoftBars';

type Props = {
  words?: PullWords; // Not there while the cards of today load.
  best?: number; // After a missed day: the card with the best streak, in place of the two cards.
  still?: boolean; // The two cards flew here from the sign-in screen, so nothing slides in again.
};

// The yellow poster: a pull is waiting. It fills the room down to the tab bar, also behind the button.
export function PullPoster({ words, best, still = false }: Props) {
  return (
    <Poster color="yellow" minHeight={MIN_HEIGHT} layout={pullLayout} still={still}>
      {(layout) => (
        <>
          {best === undefined ? <PullCards layout={layout} still={still} /> : null}
          {still ? <SoftBars layout={layout} color="accentSoft" /> : null}
          {words ? (
            <PullTitle
              layout={layout}
              words={words}
              corner={best === undefined ? 'pair' : 'keepsake'}
              still={still}
            />
          ) : null}
          {best !== undefined ? <Keepsake layout={layout} best={best} /> : null}
        </>
      )}
    </Poster>
  );
}

function Keepsake({ layout, best }: { layout: PullLayout; best: number }) {
  const { width, left, top } = keepsakePlace(layout);

  return (
    <View style={{ position: 'absolute', left, top }}>
      <BestCorner color="violet" best={best} width={width} />
    </View>
  );
}
