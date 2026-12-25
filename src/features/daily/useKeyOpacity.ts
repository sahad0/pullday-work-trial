import { useEffect } from 'react';
import { ReduceMotion, useDerivedValue, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

import type { Rarity } from '@/api/contract';

import { strengthOf, strongest } from './swipeRules';

type Options = {
  rarity: Rarity;
  x: SharedValue<number>;
  y: SharedValue<number>;
  resting: number; // the opacity while the card does not move: the answer to the last card, or 1
  faded: number; // the opacity while the card goes another way
};

// How visible one of the three buttons is. While the card moves, the other two get pale.
export function useKeyOpacity({ rarity, x, y, resting, faded }: Options) {
  const rest = useSharedValue(resting);
  useEffect(() => {
    // The answer is there at once. After it, everything comes back softly.
    rest.value = resting < 1 ? resting : withTiming(1, { duration: 180, reduceMotion: ReduceMotion.Never });
  }, [rest, resting]);

  const opacity = useDerivedValue(() => {
    const most = strongest(x.value, y.value);
    const moving = strengthOf(rarity, x.value, y.value) > 0 ? 1 : faded;
    return rest.value + (moving - rest.value) * most;
  });
  return { opacity };
}
