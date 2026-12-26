import { useWindowDimensions } from 'react-native';
import {
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { EASE_OUT } from '@/theme';

import type { SwipeCardState } from './useSwipeCard';

// How the card behind lies: a little lower, smaller and turned, so a part of its photo is visible.
const BEHIND = { x: 24, y: 10, angle: 7, scale: 0.94 };
const SETTLED_AT = 0.8; // It is in its place when the top card has moved this part of the screen width.
const COME_OUT_MS = 220;

// Where one card of the pile is. The top one follows the finger. The one behind follows the top one:
// the further that is away, the nearer this is to its place. So it also goes back when a throw is caught.
export function useDeckCard(position: number, { index, x, y, angle, shown }: SwipeCardState) {
  const { width } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const out = useSharedValue(0); // from 0, hidden under the top card, to 1, where the card behind lies

  // It does not fade in: the blank card under a photo would shine through.
  useAnimatedReaction(
    () => position <= index.value + 1,
    (visible, before) => {
      if (visible && !before)
        out.value = withTiming(1, { duration: COME_OUT_MS, easing: EASE_OUT });
      else if (!visible) out.value = 0; // After an undo it lies deeper again, and comes out once more.
    },
  );

  return useAnimatedStyle(() => {
    // Graded, and React takes it away later or keeps it for an undo. Or further down in the pile, where it
    // cannot be seen.
    if (position < index.value || position > index.value + 1) return { opacity: 0 };
    if (position === index.value) {
      return {
        opacity: shown.value,
        transform: [
          { translateX: x.value },
          { translateY: y.value },
          { rotate: `${angle.value}deg` },
          { scale: 1 },
        ],
      };
    }
    // With reduced motion nothing slides: the card is in its place as soon as it is on top.
    const settled = reducedMotion
      ? 0
      : Math.min(1, Math.hypot(x.value, y.value) / (width * SETTLED_AT));
    const behind = out.value * (1 - settled);
    return {
      opacity: 1,
      transform: [
        { translateX: BEHIND.x * behind },
        { translateY: BEHIND.y * behind },
        { rotate: `${BEHIND.angle * behind}deg` },
        { scale: 1 - (1 - BEHIND.scale) * (1 - settled) },
      ],
    };
  });
}
