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
const SWING = Easing.inOut(Easing.sin);

// Goes from 0 to 1 and back while `active`. It stops when the screen is left or closed, so nothing
// keeps running in the background. With reduced motion it stays at 0.
// With `restart` it moves at an even speed and jumps from 1 to 0, for a short film that plays again.
export function useLoop(active: boolean, duration: number, delay = 0, restart = false) {
  const isFocused = useIsFocused();
  const reducedMotion = useReducedMotion();
  const running = active && isFocused && !reducedMotion;
  const value = useSharedValue(0);

  useEffect(() => {
    if (!running) return;
    if (restart) value.value = 0;
    const move = withTiming(1, { duration, easing: restart ? Easing.linear : SWING });
    value.value = withDelay(delay, withRepeat(move, -1, !restart));
    return () => {
      cancelAnimation(value);
      // A film stays where it is. Going back would play it backwards, very fast.
      if (!restart) value.value = withTiming(0, { duration: STOP_MS });
    };
  }, [running, duration, delay, restart, value]);

  return value;
}
