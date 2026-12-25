import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { EASE_OUT } from '@/theme';

type Props = Omit<PressableProps, 'style' | 'children' | 'onPressIn' | 'onPressOut'> & {
  style: (pressed: boolean) => StyleProp<ViewStyle>;
  children: ReactNode;
};

// The touch area stays still. Only the visible part inside it shrinks.
export function PressableScale({ style, children, ...rest }: Props) {
  const reducedMotion = useReducedMotion();
  const size = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: size.value }] }));

  const animateTo = (value: number) => {
    if (!reducedMotion) size.value = withTiming(value, { duration: 100, easing: EASE_OUT });
  };

  return (
    <Pressable {...rest} onPressIn={() => animateTo(0.97)} onPressOut={() => animateTo(1)}>
      {({ pressed }) => (
        <Animated.View style={[style(pressed), animatedStyle]}>{children}</Animated.View>
      )}
    </Pressable>
  );
}
