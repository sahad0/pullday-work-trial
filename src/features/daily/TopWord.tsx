import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import type { Rarity } from '@/api/contract';
import { Word } from '@/features/onboarding/Word';
import { RARITIES } from '@/theme';

import { GRADES } from './rarity';
import { ShownAtRest } from './ShownAtRest';
import { strengthOf } from './swipeRules';
import type { Result } from './useChallenge';
import type { SwipeCardState } from './useSwipeCard';

const NO_RARITY = { face: 'border', edge: 'borderEdge' } as const;

// A long word is smaller, so every word is about as wide as the screen.
const WORD_SIZE: Record<Rarity, number> = { common: 80, holo: 132, rare: 132 };
const ANSWER_SIZE: Record<Rarity, number> = { common: 60, holo: 94, rare: 94 };

export const WORD_PLACE = {
  position: 'absolute',
  left: 0,
  right: 0,
  top: 100,
  height: 140,
} as const;

type Props = {
  isLast: boolean;
  result: Result | null;
  atRest: SharedValue<number>;
  swipe: SwipeCardState;
};

// The question, or the answer to the last card. While the card moves, the way it goes takes its place.
export function TopWord({ isLast, result, atRest, swipe }: Props) {
  let word = isLast ? (
    <Big size={92}>last one</Big>
  ) : (
    <Big size={112} dot={NO_RARITY}>
      guess
    </Big>
  );
  if (result) {
    const { rarity } = result.card;
    word = result.correct ? (
      <Big size={132} dot={RARITIES[rarity]}>
        yes
      </Big>
    ) : (
      <Big size={ANSWER_SIZE[rarity]}>{`it’s ${rarity}`}</Big>
    );
  }

  // No touches: the boxes of the giant words are taller than the letters and reach over the back arrow.
  return (
    <View
      pointerEvents="none"
      accessible
      accessibilityRole="header"
      testID={result ? 'swipe-result' : undefined}
      accessibilityLabel={result ? result.text : 'What rarity is this?'}
      style={WORD_PLACE}
    >
      <ShownAtRest atRest={atRest} importantForAccessibility="no-hide-descendants">
        {word}
      </ShownAtRest>
      {GRADES.map(({ rarity }) => (
        <WayWord key={rarity} rarity={rarity} swipe={swipe} />
      ))}
    </View>
  );
}

function WayWord({
  rarity,
  swipe: { wayX: x, wayY: y },
}: {
  rarity: Rarity;
  swipe: SwipeCardState;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(strengthOf(rarity, x.value, y.value), [0.3, 0.6], [0, 1], 'clamp'),
  }));
  return (
    <Animated.View
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, style]}
    >
      <Big size={WORD_SIZE[rarity]} dot={RARITIES[rarity]}>
        {rarity}
      </Big>
    </Animated.View>
  );
}

export function Big({
  size,
  dot,
  children,
}: {
  size: number;
  dot?: typeof NO_RARITY | (typeof RARITIES)[Rarity];
  children: string;
}) {
  return (
    <Word size={size} dot={dot} style={{ transform: [{ translateX: 24 }, { translateY: 112 }] }}>
      {children}
    </Word>
  );
}
