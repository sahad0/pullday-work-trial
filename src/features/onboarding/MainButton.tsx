import { ActivityIndicator, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { BUTTON_EDGE as EDGE, BUTTON_HEIGHT as HEIGHT } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { EASE_OUT, spacing, useTheme, type ColorName } from '@/theme';
import { playHaptics } from '@/utils/playHaptics';

import { FRAME } from './frames';

const ROUND_SCALE = 1.1; // The round button is a little larger than the long one is high.

type Props = {
  at: SharedValue<number>;
  round: boolean;
  label: string;
  loading: boolean;
  onPress: () => void;
  testID: string;
};

// One button for the whole flow: the long "Sign in" button shrinks to a round arrow button.
export function MainButton({ at, round, label, loading, onPress, testID }: Props) {
  const theme = useTheme();
  const width = useWindowDimensions().width - 2 * spacing.xl;
  const pressed = useSharedValue(0);
  const pressTo = (value: number) => {
    pressed.value = withTiming(value, { duration: 80, easing: EASE_OUT });
  };

  const sizeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      at.value,
      [FRAME.signIn - 0.4, FRAME.signIn, FRAME.win, FRAME.win + 0.5],
      [0, 1, 1, 0],
      'clamp',
    ),
    transform: [
      { scale: interpolate(at.value, [FRAME.signIn, FRAME.between], [1, ROUND_SCALE], 'clamp') },
    ],
  }));
  const faceStyle = useAnimatedStyle(() => ({ transform: [{ translateY: EDGE * pressed.value }] }));
  const labelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(at.value, [FRAME.signIn, FRAME.signIn + 0.3], [1, 0], 'clamp'),
  }));
  const arrowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(at.value, [FRAME.between - 0.4, FRAME.between], [0, 1], 'clamp'),
  }));

  return (
    <Pressable
      testID={testID}
      onPress={() => {
        playHaptics(['light']);
        onPress();
      }}
      onPressIn={() => pressTo(1)}
      onPressOut={() => pressTo(0)}
      disabled={loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: loading, busy: loading }}
      // Only the part you can see takes touches.
      style={{ alignSelf: 'flex-end', width: round ? HEIGHT : width, height: HEIGHT + EDGE }}
    >
      <Animated.View
        needsOffscreenAlphaCompositing
        style={[
          {
            position: 'absolute',
            right: 0,
            width,
            height: HEIGHT + EDGE,
            transformOrigin: 'bottom right',
          },
          sizeStyle,
        ]}
      >
        <Pill at={at} width={width} color="primaryEdge" top={EDGE} />
        <Animated.View style={[{ height: HEIGHT }, faceStyle]}>
          <Pill at={at} width={width} color="primary" top={0} />
          <Animated.View style={[StyleSheet.absoluteFill, styles.center, labelStyle]}>
            {loading ? <ActivityIndicator color={theme.textOnPrimary} /> : null}
            <AppText variant="large" weight="extraBold" color="textOnPrimary">
              Sign in
            </AppText>
          </Animated.View>
          <Animated.View
            style={[
              styles.center,
              { position: 'absolute', right: 0, width: HEIGHT, height: HEIGHT },
              arrowStyle,
            ]}
          >
            <Icon name="next" color="textOnPrimary" size={26} strokeWidth={2.8} />
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

type PillProps = { at: SharedValue<number>; width: number; color: ColorName; top: number };

// Two circles and a bar between them. The left circle moves to the right one and the bar gets shorter,
// so the ends stay round. Changing the width instead would lay out the screen again on every frame.
function Pill({ at, width, color, top }: PillProps) {
  const theme = useTheme();
  const bar = width - HEIGHT;
  const leftStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(at.value, [FRAME.signIn, FRAME.between], [0, bar], 'clamp') },
    ],
  }));
  const barStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: interpolate(at.value, [FRAME.signIn, FRAME.between], [1, 0], 'clamp') }],
  }));
  const part = {
    position: 'absolute',
    top,
    height: HEIGHT,
    backgroundColor: theme[color],
  } as const;
  const circle = { ...part, width: HEIGHT, borderRadius: HEIGHT / 2 };

  return (
    <>
      <Animated.View
        style={[part, { left: HEIGHT / 2, width: bar, transformOrigin: 'right' }, barStyle]}
      />
      <Animated.View style={[circle, { left: 0 }, leftStyle]} />
      <View style={[circle, { right: 0 }]} />
    </>
  );
}

const styles = StyleSheet.create({
  center: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
});
