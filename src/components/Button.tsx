import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { EASE_OUT, radius, spacing, useTheme, type ButtonColors } from '@/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

type Variant = 'primary' | 'secondary';

export const BUTTON_HEIGHT = 58;
export const BUTTON_EDGE = 4; // the darker layer below the button

// The edge is the darker layer below the button.
const VARIANTS: Record<Variant, ButtonColors> = {
  primary: { background: 'primary', edge: 'primaryEdge', text: 'textOnPrimary' },
  secondary: { background: 'surfaceMuted', edge: 'border', text: 'textPrimary' },
};

export type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  colors?: ButtonColors; // instead of the colours of the variant
  shine?: ReactNode; // light on the button, below the label. Cut off at its edge
  icon?: IconName; // after the label
  flat?: boolean; // the big main button of a tab screen: larger label, no edge
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  testID?: string;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  colors = VARIANTS[variant],
  shine,
  icon,
  flat = false,
  loading = false,
  disabled = false,
  accessibilityLabel = label,
  testID,
}: ButtonProps) {
  const theme = useTheme();
  const reducedMotion = useReducedMotion();
  const offset = useSharedValue(0);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));
  const { background, edge, text } = colors;
  const raised = !flat;
  const blocked = disabled || loading;

  const moveTo = (value: number) => {
    if (raised && !reducedMotion)
      offset.value = withTiming(value, { duration: 80, easing: EASE_OUT });
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  const faceColor = (pressed: boolean) => {
    if (pressed && (flat || reducedMotion)) return theme[edge];
    return theme[background];
  };

  return (
    <Pressable
      testID={testID}
      onPress={handlePress}
      onPressIn={() => moveTo(BUTTON_EDGE)}
      onPressOut={() => moveTo(0)}
      disabled={blocked}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: blocked, busy: loading }}
      style={{ paddingBottom: raised ? BUTTON_EDGE : 0, opacity: disabled ? 0.5 : 1 }}
    >
      {({ pressed }) => (
        <>
          {raised ? (
            <View
              style={{
                position: 'absolute',
                top: BUTTON_EDGE,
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
                minHeight: BUTTON_HEIGHT,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: flat ? spacing.md : spacing.sm,
                paddingHorizontal: spacing.xl,
                paddingVertical: spacing.sm,
                borderRadius: flat ? BUTTON_HEIGHT * 0.41 : radius.full,
                borderCurve: 'continuous',
                backgroundColor: faceColor(pressed),
                overflow: shine ? 'hidden' : 'visible',
              },
              animatedStyle,
            ]}
          >
            {shine}
            {loading ? <ActivityIndicator color={theme[text]} /> : null}
            <AppText
              variant={flat ? 'subhead' : 'large'}
              weight="extraBold"
              color={text}
              align="center"
              style={{ flexShrink: 1 }}
            >
              {label}
            </AppText>
            {icon ? <Icon name={icon} color={text} size={26} strokeWidth={2.8} /> : null}
          </Animated.View>
        </>
      )}
    </Pressable>
  );
}
