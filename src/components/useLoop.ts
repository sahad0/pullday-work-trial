import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import {
  cancelAnimation,
  Easing,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

const STOP_MS = 150;

// Goes from 0 to 1 and back while `active`. It stops when the screen is left or closed, so nothing
// keeps running in the background. With reduced motion it stays at 0.
export function useLoop(active: boolean, duration: number, delay = 0) {
  const isFocused = useIsFocused();
  const reducedMotion = useReducedMotion();
  const running = active && isFocused && !reducedMotion;
  const value = useSharedValue(0);

  useEffect(() => {
    if (!running) return;
    const swing = withTiming(1, { duration, easing: Easing.inOut(Easing.sin) });
    value.value = withDelay(delay, withRepeat(swing, -1, true));
    return () => {
      cancelAnimation(value);
      value.value = withTiming(0, { duration: STOP_MS });
    };
  }, [running, duration, delay, value]);

  return value;
}
