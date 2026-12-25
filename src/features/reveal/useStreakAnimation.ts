import { useEffect } from 'react';
import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { spring, STREAK, tween } from './timing';

// Beat 1: the flame lights and the number rolls. In the frame where it lands everything answers: the
// number and the flame jump, and the phone taps. Then today's card follows.
export function useStreakAnimation(onNumberLanded: () => void) {
  const still = useReducedMotion();
  const ignite = useSharedValue(0);
  const punch = useSharedValue(0);
  const today = useSharedValue(0);
  const landed = useSharedValue(false);

  useEffect(() => {
    ignite.value = spring(STREAK.ignite, 0.42);
  }, [ignite]);

  const land = () => {
    'worklet';
    if (landed.value) return; // The spring swings past the end more than once.
    landed.value = true;
    scheduleOnRN(onNumberLanded);
    today.value = spring(STREAK.today, 0.5);
    if (still) return;
    punch.value = withSequence(tween(STREAK.punch), spring(STREAK.punchSettle, 0.45, 0));
  };

  // Shoots up from the ground, and jumps once more when the number lands.
  const igniteStyle = useAnimatedStyle(() => {
    const jump = 0.12 * punch.value;
    return {
      opacity: Math.min(1, ignite.value * 3),
      transform: still
        ? []
        : [
            { scaleX: 0.5 + 0.5 * ignite.value + jump },
            { scaleY: 0.15 + 0.85 * ignite.value + jump },
          ],
    };
  });

  const numberStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.18 * punch.value }] }));
  const labelStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.05 * punch.value }] }));

  return { today, land, igniteStyle, numberStyle, labelStyle };
}
