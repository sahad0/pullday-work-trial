import { StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';

import { CardEffects } from '@/components/CardEffects';
import { CardFrame, frameSizes, frameWidthFor } from '@/components/CardFrame';
import { cardColors, EMPTY_CARD } from '@/theme';
import { formatCardName } from '@/utils/format';

import { CardPhoto } from './CardPhoto';
import type { CardViewProps } from './CardScreen';
import type { CardFlight, Place } from './useCardFlight';
import type { CardTouch } from './useCardTouch';

type Props = Pick<CardViewProps, 'card' | 'owned' | 'largeUrl' | 'shines'> & {
  place: Place; // of the photo
  flight: CardFlight;
  touch: CardTouch;
};

// The large card: the photo on a thick card in the colour of its rarity. Each view around it has one
// movement: the flight, then the tilt.
export function CardHero({ card, owned, largeUrl, shines, place, flight, touch }: Props) {
  const { gesture, tiltStyle, lean, sheen } = touch;
  const width = frameWidthFor(place.width);
  const { margin } = frameSizes(width);
  const placeStyle = [
    { position: 'absolute' as const, left: place.x - margin, top: place.y - margin, zIndex: 1 },
    flight.flightStyle,
  ];

  let label = 'Loading the card';
  if (card) {
    label = `${formatCardName(card.cardName)}, ${card.rarity}`;
    if (owned !== undefined) label += owned ? ', owned' : ', not owned';
  }

  return (
    <Animated.View style={placeStyle}>
      <GestureDetector gesture={gesture}>
        {/* This view does not tilt and takes the touches. Only the card inside it tilts. */}
        <View collapsable={false} accessible accessibilityRole="image" accessibilityLabel={label}>
          <Animated.View style={tiltStyle}>
            <CardFrame
              width={width}
              colors={card ? cardColors(card.rarity, owned !== false) : EMPTY_CARD}
              shadow
            >
              {card ? (
                <CardPhoto
                  card={card}
                  // Not during the flight, so nothing heavy loads while the card moves.
                  largeUrl={flight.landed ? largeUrl : null}
                  missing={owned === false}
                  width={place.width}
                  onDisplay={flight.open}
                />
              ) : null}
              {card && shines ? (
                <Animated.View
                  pointerEvents="none"
                  style={[StyleSheet.absoluteFill, { margin }, flight.lightStyle]}
                >
                  <CardEffects rarity={card.rarity} width={place.width} lean={lean} sheen={sheen} />
                </Animated.View>
              ) : null}
            </CardFrame>
          </Animated.View>
        </View>
      </GestureDetector>
    </Animated.View>
  );
}
