import type { ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { radius, useTheme } from '@/theme';

import { useLanding } from './landing';

export type BoneShape = 'text' | 'pill';

// The grey bar of a placeholder. It fills its parent.
export function BoneBar({ shape = 'text' }: { shape?: BoneShape }) {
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
          borderRadius: shape === 'text' ? radius.sm : radius.xl,
          borderCurve: 'continuous',
          backgroundColor: theme.surfaceMuted,
        },
        fade,
      ]}
    />
  );
}

// A placeholder exactly as big as what will replace it: that is inside, but not visible.
export function Bone({ shape, children }: { shape?: BoneShape; children: ReactNode }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={{ alignSelf: shape === 'pill' ? 'stretch' : 'flex-start' }}
    >
      <BoneBar shape={shape} />
      <View style={{ opacity: 0 }}>{children}</View>
    </View>
  );
}
