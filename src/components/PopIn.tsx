import { useEffect, type ReactNode } from 'react';
import type { ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

import { splashLeft } from '@/utils/splashLeft';

export const POP_STEP_MS = 45; // between two things of one row that pop in one by one

type Props = { delay?: number; style?: ViewStyle; children: ReactNode };

// Springs in once, when it is first shown. With reduced motion on, it is simply there.
export function PopIn({ delay = 0, style, children }: Props) {
  const shown = useSharedValue(0);

  useEffect(() => {
    shown.value = withDelay(
      splashLeft() + delay,
      withSpring(1, { duration: 400, dampingRatio: 0.5 }),
    );
  }, [shown, delay]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, shown.value),
    transform: [{ scale: 0.9 + shown.value * 0.1 }],
  }));

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>;
}
