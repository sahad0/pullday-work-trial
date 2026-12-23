import { useEffect } from 'react';
import {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { scale } from '@/utils/scale';

import { LINEAR, spring, STREAK, tween } from './timing';

const ARC_STARTS = 0.4; // Until here the "+1" pops in and waits.
const ARC = { x: scale(104), y: scale(-40), height: scale(26) };

// Beat 1: the flame lights, a "+1" flies into the number, and the number rolls. In the frame where it
// lands everything answers: the number and the flame jump, sparkles fly, and the phone taps. Then
// today's dot follows.
export function useStreakAnimation(onNumberLanded: () => void) {
  const still = useReducedMotion();
  const ignite = useSharedValue(0);
  const plusOne = useSharedValue(0);
  const punch = useSharedValue(0);
  const sparks = useSharedValue(0);
  const today = useSharedValue(0);
  const landed = useSharedValue(false);

  useEffect(() => {
    ignite.value = spring(STREAK.ignite, 0.42);
    if (!still) plusOne.value = tween(STREAK.plusOne, 1, LINEAR);
  }, []);

  const land = () => {
    'worklet';
    if (landed.value) return; // The spring swings past the end more than once.
    landed.value = true;
    scheduleOnRN(onNumberLanded);
    today.value = spring(STREAK.today, 0.5);
    if (still) return;
    punch.value = withSequence(tween(STREAK.punch), spring(STREAK.punchSettle, 0.45, 0));
    sparks.value = tween(STREAK.sparks);
  };

  // Shoots up from the ground, and jumps once more when the number lands.
  const igniteStyle = useAnimatedStyle(() => {
    const jump = 0.12 * punch.value;
    return {
      opacity: Math.min(1, ignite.value * 3),
      transform: still
        ? []
        : [{ scaleX: 0.5 + 0.5 * ignite.value + jump }, { scaleY: 0.15 + 0.85 * ignite.value + jump }],
    };
  });

  const plusOneStyle = useAnimatedStyle(() => {
    const flown = interpolate(plusOne.value, [ARC_STARTS, 1], [0, 1], 'clamp');
    const away = 1 - flown * flown; // Slow at first, then it falls in.
    return {
      opacity: interpolate(plusOne.value, [0, 0.12, 0.88, 1], [0, 1, 1, 0]),
      transform: [
        { translateX: ARC.x * away },
        { translateY: ARC.y * away - ARC.height * Math.sin(flown * Math.PI) },
        { scale: interpolate(plusOne.value, [0, 0.18, 0.28, 0.6, 1], [0.4, 1.15, 1, 1, 0.6]) },
      ],
    };
  });

  const numberStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.18 * punch.value }] }));
  const labelStyle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.05 * punch.value }] }));

  return { today, sparks, land, igniteStyle, plusOneStyle, numberStyle, labelStyle };
}
