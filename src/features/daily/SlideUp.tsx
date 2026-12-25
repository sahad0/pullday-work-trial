import { useIsFocused } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

import { splashLeft } from '@/utils/splashLeft';

import { useLanding } from './landing';

// A soft start and stop. Never past its place, or the page would show below it.
const SLIDE = { duration: 600, dampingRatio: 1 };
const AFTER_LANDING_MS = 160; // After signing in the streak arrives first.

// Fills its parent, and slides up over `distance` once, when the screen is seen for the first time. Until then
// it waits below, for example while the reveal is still on top. With reduced motion it is simply there.
// Mount it when the distance is known: with a wrong first distance it is seen in its place for a moment.
// With `still` it is already there.
export function SlideUp({
  distance,
  still = false,
  children,
}: {
  distance: number;
  still?: boolean;
  children: ReactNode;
}) {
  const reducedMotion = useReducedMotion();
  const isFocused = useIsFocused();
  const [delay] = useState(useLanding()?.landed ? AFTER_LANDING_MS : 0);
  const shown = useSharedValue(reducedMotion || still ? 1 : 0);

  useEffect(() => {
    if (isFocused) shown.value = withDelay(splashLeft() + delay, withSpring(1, SLIDE));
  }, [isFocused, delay, shown]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - shown.value) * distance }],
  }));

  return <Animated.View style={[StyleSheet.absoluteFill, style]}>{children}</Animated.View>;
}
