import type { ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { radius, useTheme, type ColorName } from '@/theme';

import { useLanding } from './landing';

export type BoneShape = 'text' | 'pill';

type BarProps = { shape?: BoneShape; corner?: number; color?: ColorName };

// The bar of a placeholder, grey unless it lies on a poster. It fills its parent.
export function BoneBar({
  shape = 'text',
  corner = shape === 'text' ? radius.sm : radius.xl,
  color = 'surfaceMuted',
}: BarProps) {
  const theme = useTheme();
  const landing = useLanding();
  const fade = useAnimatedStyle(() => ({ opacity: landing ? landing.bones.value : 1 }));
  const inset = shape === 'text' ? '15%' : 0;

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: inset,
          bottom: inset,
          left: 0,
          right: 0,
          borderRadius: corner,
          borderCurve: 'continuous',
          backgroundColor: theme[color],
        },
        fade,
      ]}
    />
  );
}

// A placeholder exactly as big as what will replace it: that is inside, but not visible.
export function Bone({
  shape,
  color,
  children,
}: {
  shape?: BoneShape;
  color?: ColorName;
  children: ReactNode;
}) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={{ alignSelf: shape === 'pill' ? 'stretch' : 'flex-start' }}
    >
      <BoneBar shape={shape} color={color} />
      <View style={{ opacity: 0 }}>{children}</View>
    </View>
  );
}
