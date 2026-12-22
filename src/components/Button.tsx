import * as Haptics from 'expo-haptics';
import { ActivityIndicator, Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { MIN_TOUCH, radius, spacing, useTheme, type ColorName } from '@/theme';

import { AppText } from './AppText';

type Variant = 'primary' | 'accent' | 'secondary' | 'ghost';

const HEIGHT = 58;
const EDGE = 4;

// The edge is the darker layer below the button. No edge means a flat text button.
const VARIANTS: Record<Variant, { background?: ColorName; edge?: ColorName; text: ColorName }> = {
  primary: { background: 'primary', edge: 'primaryEdge', text: 'textOnPrimary' },
  accent: { background: 'accent', edge: 'accentEdge', text: 'onAccent' },
  secondary: { background: 'surfaceMuted', edge: 'border', text: 'textPrimary' },
  ghost: { text: 'primary' },
};

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  testID?: string;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  accessibilityLabel = label,
  testID,
}: Props) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const offset = useSharedValue(0);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));
  const { background, edge, text } = VARIANTS[variant];
  const blocked = disabled || loading;

  const moveTo = (value: number) => {
    if (edge && !reducedMotion) offset.value = withTiming(value, { duration: 80 });
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  const faceColor = (pressed: boolean) => {
    if (!edge) return pressed ? theme.lavender : undefined;
    if (pressed && reducedMotion) return theme[edge];
    return background && theme[background];
  };

  return (
    <Pressable
      testID={testID}
      onPress={handlePress}
      onPressIn={() => moveTo(EDGE)}
      onPressOut={() => moveTo(0)}
      disabled={blocked}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: blocked, busy: loading }}
      style={{ paddingBottom: edge ? EDGE : 0, opacity: disabled ? 0.5 : 1 }}
    >
      {({ pressed }) => (
        <>
          {edge ? (
            <View
              style={{
                position: 'absolute',
                top: EDGE,
                bottom: 0,
                left: 0,
                right: 0,
                borderRadius: radius.full,
                backgroundColor: theme[edge],
              }}
            />
          ) : null}
          <Animated.View
            style={[
              {
                minHeight: edge ? HEIGHT : MIN_TOUCH,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: spacing.sm,
                paddingHorizontal: edge ? spacing.xl : spacing.lg,
                paddingVertical: spacing.sm,
                borderRadius: radius.full,
                backgroundColor: faceColor(pressed),
              },
              animatedStyle,
            ]}
          >
            {loading ? <ActivityIndicator color={theme[text]} /> : null}
            <AppText
              variant={edge ? 'large' : 'body'}
              weight={edge ? 'extraBold' : 'bold'}
              color={text}
              align="center"
              style={{ flexShrink: 1 }}
            >
              {label}
            </AppText>
          </Animated.View>
        </>
      )}
    </Pressable>
  );
}
