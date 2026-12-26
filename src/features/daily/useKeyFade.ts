import { useEffect } from 'react';
import {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { KEY } from './keyLook';

// An opacity that goes to `target` as softly as the grade keys do. It starts at `from`.
export function useKeyFade(target: number, from = target) {
  const opacity = useSharedValue(from);
  useEffect(() => {
    opacity.value = withTiming(target, {
      duration: KEY.fadeMs,
      reduceMotion: ReduceMotion.Never,
    });
  }, [opacity, target]);
  return useAnimatedStyle(() => ({ opacity: opacity.value }));
}
