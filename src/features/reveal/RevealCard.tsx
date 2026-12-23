import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { type SharedValue } from 'react-native-reanimated';

import type { ServerCard } from '@/api/types';
import { CARD_RATIO } from '@/components/BlankCard';
import { CardEffects } from '@/components/CardEffects';
import { CardImage } from '@/components/CardImage';
import { CardBack } from '@/components/CardBack';
import { RARITY_EFFECTS } from '@/components/rarityEffects';
import { formatCardName, formatGrade } from '@/utils/format';

import type { Beat } from './useBeat';
import { useCardTilt } from './useYoursAnimation';

type AnimatedStyle = ComponentProps<typeof Animated.View>['style'];

type Props = {
  card: ServerCard;
  width: number;
  beat: Beat;
  sheen: SharedValue<number>;
  outline: SharedValue<number>;
  showOff: SharedValue<number>;
  turnStyle: AnimatedStyle;
  backStyle: AnimatedStyle;
  frontStyle: AnimatedStyle;
  onPress: () => void;
};

// One card with two sides. The front is there from the start, so its picture is loaded before the turn.
export function RevealCard({
  card,
  width,
  beat,
  sheen,
  outline,
  showOff,
  turnStyle,
  backStyle,
  frontStyle,
  onPress,
}: Props) {
  const { gesture, tiltStyle, lean } = useCardTilt({
    enabled: beat === 'revealed',
    width,
    height: width / CARD_RATIO,
    showOff,
  });
  const waiting = beat === 'ready';
  const facts = `${formatCardName(card.cardName)}, ${card.rarity}, ${formatGrade(card.grader, card.grade)}`;

  return (
    <GestureDetector gesture={gesture}>
      {/* This view stays still and takes the touches. Only the card inside it moves. */}
      <View collapsable={false}>
        <Pressable
          testID="reveal-card"
          onPress={onPress}
          disabled={!waiting}
          accessibilityRole={waiting ? 'button' : 'image'}
          accessibilityLabel={beat === 'revealed' ? facts : 'Your new card, face down'}
          accessibilityHint={waiting ? 'Turns the card over' : undefined}
        >
          <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <Animated.View style={tiltStyle}>
              <Animated.View style={turnStyle}>
                <Animated.View style={backStyle}>
                  <CardBack width={width} variant={RARITY_EFFECTS[card.rarity].back} />
                </Animated.View>
                <Animated.View style={[StyleSheet.absoluteFill, frontStyle]}>
                  <CardImage card={card} width={width} size="large" />
                  <CardEffects rarity={card.rarity} width={width} lean={lean} sheen={sheen} outline={outline} />
                </Animated.View>
              </Animated.View>
            </Animated.View>
          </View>
        </Pressable>
      </View>
    </GestureDetector>
  );
}
