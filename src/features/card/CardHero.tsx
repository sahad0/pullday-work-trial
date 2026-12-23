import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';

import { CardEffects } from '@/components/CardEffects';
import { useTheme } from '@/theme';
import { formatCardName } from '@/utils/format';

import { CardPhoto } from './CardPhoto';
import type { KnownCard } from './useCard';
import type { CardTouch } from './useCardTouch';

type AnimatedStyle = ComponentProps<typeof Animated.View>['style'];

type Props = {
  card?: KnownCard;
  largeUrl?: string | null;
  owned?: boolean; // undefined: not known
  shines: boolean;
  width: number;
  touch: CardTouch;
  flightStyle: AnimatedStyle;
  lightStyle: AnimatedStyle;
  veilStyle: AnimatedStyle;
  onDisplay: () => void;
};

// The large card. Each view around the picture has one movement: the flight, then the tilt.
export function CardHero({ card, largeUrl, owned, shines, width, touch, flightStyle, lightStyle, veilStyle, onDisplay }: Props) {
  const theme = useTheme();
  const { gesture, tiltStyle, lean, sheen } = touch;

  let label = 'Loading the card';
  if (card) {
    label = `${formatCardName(card.cardName)}, ${card.rarity}`;
    if (owned !== undefined) label += owned ? ', owned' : ', not owned';
  }

  return (
    <Animated.View style={flightStyle}>
      <GestureDetector gesture={gesture}>
        {/* This view does not tilt and takes the touches. Only the card inside it tilts. */}
        <View collapsable={false} accessible accessibilityRole="image" accessibilityLabel={label}>
          <Animated.View
            style={[{ borderRadius: width * 0.04, boxShadow: `0px 14px 32px ${theme.softShadow}` }, tiltStyle]}
          >
            <CardPhoto
              card={card}
              largeUrl={largeUrl}
              missing={owned === false}
              width={width}
              veilStyle={veilStyle}
              onDisplay={onDisplay}
            />
            {card && shines ? (
              <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, lightStyle]}>
                <CardEffects rarity={card.rarity} width={width} lean={lean} sheen={sheen} />
              </Animated.View>
            ) : null}
          </Animated.View>
        </View>
      </GestureDetector>
    </Animated.View>
  );
}
