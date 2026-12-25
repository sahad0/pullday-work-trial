import { Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { useSharedValue } from 'react-native-reanimated';

import type { ServerCard } from '@/api/types';
import { CARD_RATIO } from '@/components/BlankCard';
import { WAITING_BACK } from '@/components/CardBack';
import { CardEffects } from '@/components/CardEffects';
import { frameSizes } from '@/components/CardFrame';
import { HeldCard } from '@/components/HeldCard';
import { CardShadow, ThickCard } from '@/components/ThickCard';
import { formatCardName, formatGrade } from '@/utils/format';

import type { Beat } from './useBeat';
import type { useMoment } from './useMoment';
import { useCardTilt } from './useCardTilt';

type Props = {
  card: ServerCard;
  width: number;
  beat: Beat;
  moment: ReturnType<typeof useMoment>;
  onPress: () => void;
};

// One card with two sides. Its front is in the colour of its rarity. Face up it leans to the finger. The front is there
// from the start, so its photo is loaded before the turn.
export function TurningCard({ card, width, beat, moment, onPress }: Props) {
  const none = useSharedValue(0);
  const { height, photoWidth } = frameSizes(width);
  const { gesture, tiltStyle, lean } = useCardTilt({ enabled: beat === 'revealed', width, height });
  const waiting = beat === 'streak' || beat === 'ready';
  const facts = `${formatCardName(card.cardName)}, ${card.rarity}, ${formatGrade(card.grader, card.grade)}`;
  const backWidth = height * CARD_RATIO; // Both sides are equally high, so the turn has no jump.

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
              <Animated.View
                style={[StyleSheet.absoluteFill, { alignItems: 'center' }, moment.shadowStyle]}
              >
                <CardShadow width={backWidth} height={height} />
              </Animated.View>
              <Animated.View style={moment.cardStyle}>
                <Animated.View style={moment.frontStyle}>
                  <HeldCard card={card} width={width} rarity={card.rarity} shadow={false}>
                    <CardEffects rarity={card.rarity} width={photoWidth} lean={lean} sheen={none} />
                  </HeldCard>
                </Animated.View>
                <Animated.View
                  style={[StyleSheet.absoluteFill, { alignItems: 'center' }, moment.backStyle]}
                >
                  <ThickCard width={backWidth} back={WAITING_BACK} shadow={false} />
                </Animated.View>
              </Animated.View>
            </Animated.View>
          </View>
        </Pressable>
      </View>
    </GestureDetector>
  );
}
