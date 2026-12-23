import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';

import type { ServerCard } from '@/api/types';
import { CardImage } from '@/components/CardImage';
import { RARITIES } from '@/theme';
import { formatCardName } from '@/utils/format';

import { DirectionPill } from './DirectionPill';
import { GRADES } from './rarity';
import type { SwipeCardState } from './useSwipeCard';

type Props = { card: ServerCard; width: number; swipe: SwipeCardState };

// Two layers: a view that is fully transparent gets no touches, so only the inner one fades.
// This way a swipe counts even before the next card has faded in.
export function SwipeCard({ card, width, swipe }: Props) {
  return (
    <GestureDetector gesture={swipe.gesture}>
      <Animated.View
        testID="swipe-card"
        accessible
        accessibilityLabel={`${formatCardName(card.cardName)}, ${card.setName}. Sort it with the buttons below.`}
        accessibilityActions={GRADES.map(({ rarity }) => ({ name: rarity, label: `Grade as ${RARITIES[rarity].label}` }))}
        onAccessibilityAction={({ nativeEvent }) => {
          const grade = GRADES.find(({ rarity }) => rarity === nativeEvent.actionName);
          if (grade) swipe.grade(grade.rarity);
        }}
        style={swipe.moveStyle}
      >
        <Animated.View importantForAccessibility="no-hide-descendants" style={swipe.appearStyle}>
          <CardImage card={card} width={width} size="large" />
          <View style={{ position: 'absolute', top: '45%', bottom: 0, left: 0, right: 0 }}>
            {GRADES.map((grade) => (
              <DirectionPill key={grade.rarity} grade={grade} x={swipe.x} y={swipe.y} />
            ))}
          </View>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}
