import { useWindowDimensions, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { cardColors, FADED } from '@/theme';
import { formatCardName } from '@/utils/format';

import { CardBody } from './CardBody';
import { CardFacts } from './CardFacts';
import { CardHero } from './CardHero';
import { cardLayout } from './cardLayout';
import { CardPage } from './CardPage';
import type { CardViewProps } from './CardScreen';
import { CardWords } from './CardWords';
import { rarityShare } from './copies/copies';
import { GiantName } from './GiantName';
import { useCardFlight } from './useCardFlight';
import { useCardTouch } from './useCardTouch';
import { usePageScroll } from './usePageScroll';

// The page of a card. The first screen has the name, the facts, the card and the top of the first poster. All of it is
// there from the first frame of the flight. What the server has not sent yet has a bar in its place.
export function CardView({
  id,
  card,
  largeUrl,
  facts,
  factsFailed,
  offline,
  owned,
  acquiredDay,
  shines,
  from,
  leave,
  problem,
}: CardViewProps) {
  const name = card ? formatCardName(card.cardName) : '';
  const missing = owned === false;
  const layout = useLayout(name, missing);
  const { unit } = layout;
  const scroll = usePageScroll(layout.nameBottom);

  let rotation = card?.rarity === 'common' ? -3 : 3;
  if (missing) rotation = 0;
  const flight = useCardFlight({
    from,
    to: layout.photo,
    rotation,
    beforeFlight: scroll.toTop,
    leave,
  });
  const inPlace = flight.landed && !flight.inFlight;
  const touch = useCardTouch({ width: layout.photo.width, ready: inPlace, shines });

  return (
    <CardPage id={id} name={name} flight={flight} scroll={scroll} problem={problem}>
      {card ? (
        <GiantName
          {...layout.name}
          label={name}
          unit={unit}
          opacity={missing ? FADED : 1}
          skin={cardColors(card.rarity, !missing)}
          flight={flight}
        />
      ) : null}
      <CardHero
        card={card}
        owned={owned}
        largeUrl={largeUrl}
        shines={shines}
        place={layout.photo}
        flight={flight}
        touch={touch}
      />
      {card ? (
        // One group with one opacity, so everything around the card comes and goes with its flight.
        <Animated.View
          pointerEvents="box-none"
          needsOffscreenAlphaCompositing
          style={flight.wordsStyle}
        >
          <View pointerEvents="none" style={{ height: layout.bodyTop }} />
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: 30 * unit,
              right: 24 * unit,
              top: layout.factsTop,
            }}
          >
            <CardFacts
              facts={facts}
              failed={factsFailed}
              offline={offline}
              muted={missing}
              unit={unit}
              fontScale={layout.fontScale}
            />
          </View>
          <CardBody
            facts={facts}
            owned={owned}
            acquiredDay={acquiredDay}
            layout={layout}
            inPlace={inPlace}
          />
          <CardWords
            card={card}
            owned={owned}
            acquiredDay={acquiredDay}
            share={facts?.compared && rarityShare(facts.compared)}
            isLoading={!facts && !factsFailed}
            layout={layout}
          />
        </Animated.View>
      ) : null}
    </CardPage>
  );
}

function useLayout(name: string, missing: boolean) {
  const { width: screenWidth, height: screenHeight } = useSafeAreaFrame(); // not useWindowDimensions, see usePage
  const { fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return cardLayout(name, missing, { screenWidth, screenHeight, insets, fontScale });
}
