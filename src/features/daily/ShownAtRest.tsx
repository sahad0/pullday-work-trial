import type { ReactNode } from 'react';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

type Props = {
  atRest: SharedValue<number>;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
} & Pick<ViewProps, 'importantForAccessibility'>;

// The question, or a part of the last result. It is gone as soon as the next card moves, see useAtRest.
export function ShownAtRest({ atRest, style, importantForAccessibility, children }: Props) {
  const shownStyle = useAnimatedStyle(() => ({ opacity: atRest.value }));
  return (
    <Animated.View
      pointerEvents="none"
      importantForAccessibility={importantForAccessibility}
      style={[style, shownStyle]}
    >
      {children}
    </Animated.View>
  );
}
