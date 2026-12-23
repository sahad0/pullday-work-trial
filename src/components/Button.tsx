import * as Haptics from 'expo-haptics';
import { ActivityIndicator, Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { EASE_OUT, MIN_TOUCH, radius, spacing, useTheme, type ColorName } from '@/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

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

export type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: Variant;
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
  const { background, edge, text } = VARIANTS[variant];
  const raised = edge && !flat;
  const blocked = disabled || loading;

  const moveTo = (value: number) => {
    if (raised && !reducedMotion) offset.value = withTiming(value, { duration: 80, easing: EASE_OUT });
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  const faceColor = (pressed: boolean) => {
    if (!edge) return pressed ? theme.lavender : undefined;
    if (pressed && (flat || reducedMotion)) return theme[edge];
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
      style={{ paddingBottom: raised ? EDGE : 0, opacity: disabled ? 0.5 : 1 }}
    >
      {({ pressed }) => (
        <>
          {raised ? (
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
                gap: flat ? spacing.md : spacing.sm,
                paddingHorizontal: edge ? spacing.xl : spacing.lg,
                paddingVertical: spacing.sm,
                borderRadius: flat ? HEIGHT * 0.41 : radius.full,
                borderCurve: 'continuous',
                backgroundColor: faceColor(pressed),
              },
              animatedStyle,
            ]}
          >
            {loading ? <ActivityIndicator color={theme[text]} /> : null}
            <AppText
              variant={flat ? 'subhead' : edge ? 'large' : 'body'}
              weight={edge ? 'extraBold' : 'bold'}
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
