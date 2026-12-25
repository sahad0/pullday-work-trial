import { Pressable, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { EASE_OUT, MIN_TOUCH, radius, useTheme } from '@/theme';

import { BUTTON_EDGE } from './Button';
import { Icon } from './Icon';

const FACE = MIN_TOUCH - BUTTON_EDGE; // With its edge the button is exactly as high as the touch area.

type Props = { onPress: () => void; accessibilityHint?: string; testID?: string };

// Round and thick like the main buttons, but cream: it must not be the loudest thing on a page.
export function BackButton({ onPress, accessibilityHint, testID }: Props) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const offset = useSharedValue(0);
  const faceStyle = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));

  // Pressed, the face goes down onto its edge.
  const moveTo = (value: number) => {
    if (!reducedMotion) offset.value = withTiming(value, { duration: 80, easing: EASE_OUT });
  };

  const circle = { width: FACE, height: FACE, borderRadius: radius.full };

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      onPressIn={() => moveTo(BUTTON_EDGE)}
      onPressOut={() => moveTo(0)}
      accessibilityRole="button"
      accessibilityLabel="Back"
      accessibilityHint={accessibilityHint}
      style={{ width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center' }}
    >
      {({ pressed }) => (
        <>
          <View
            style={[
              circle,
              { position: 'absolute', top: BUTTON_EDGE, backgroundColor: theme.creamEdge },
            ]}
          />
          <Animated.View
            style={[
              circle,
              {
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: theme.creamEdge,
                backgroundColor: pressed ? theme.creamTint : theme.cream,
              },
              faceStyle,
            ]}
          >
            <Icon name="arrowLeft" strokeWidth={2.8} />
          </Animated.View>
        </>
      )}
    </Pressable>
  );
}
