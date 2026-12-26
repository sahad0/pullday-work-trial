import { interpolate, useDerivedValue } from 'react-native-reanimated';

import { strongest } from './swipeRules';
import type { SwipeCardState } from './useSwipeCard';

// 1 while the top card lies still, and 0 as soon as it moves. The question and the last result are seen only at 1.
// `answered` is how far React is. When the pile is further than that, React's result is of an older card: also 0.
// After an undo the pile is behind React for a moment. Then what is shown stays, so nothing blinks.
export function useAtRest({ index, wayX, wayY }: SwipeCardState, answered: number) {
  return useDerivedValue(() =>
    index.value <= answered
      ? interpolate(strongest(wayX.value, wayY.value), [0.05, 0.3], [1, 0], 'clamp')
      : 0,
  );
}
