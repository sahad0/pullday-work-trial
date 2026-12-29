import { useEffect, type ReactNode } from 'react';
import type { ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { EASE_OUT } from '@/theme';

type Props = { delay: number; rise?: number; style?: ViewStyle; children: ReactNode };

// Used instead of Reanimated's `entering`, which left the content hidden with reduced motion on.
export function FadeUp({ delay, rise = 24, style, children }: Props) {
  const shown = useSharedValue(0);

  useEffect(() => {
    shown.value = withDelay(delay, withTiming(1, { duration: 250, easing: EASE_OUT }));
  }, [shown, delay]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ translateY: (1 - shown.value) * rise }],
  }));

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}
