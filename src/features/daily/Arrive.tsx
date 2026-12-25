import { useState, type ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';

import { FadeUp } from '@/components/FadeUp';
import type { ColorName } from '@/theme';

import { BoneBar, type BoneShape } from './Bone';
import { useLanding } from './landing';

const STEP_MS = 80;

// `order` is the place in the row of things that arrive, from top to bottom. `bone` is the placeholder that
// fades away below it.
type Props = {
  order: number;
  bone?: BoneShape;
  boneColor?: ColorName;
  style?: ViewStyle;
  children: ReactNode;
};

// After signing in, a part of Today fades in and rises to its place. Any other time it is simply there.
export function Arrive({ order, bone, boneColor, style, children }: Props) {
  // Decided once: when the landing ends, what already arrived stays as it is.
  const [landed] = useState(useLanding()?.landed);
  if (!landed) return children;

  return (
    <View style={[{ alignSelf: bone === 'text' ? 'flex-start' : undefined }, style]}>
      {bone ? <BoneBar shape={bone} color={boneColor} /> : null}
      <FadeUp delay={order * STEP_MS} style={style}>
        {children}
      </FadeUp>
    </View>
  );
}
