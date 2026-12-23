import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useTheme, type ColorName } from '@/theme';

import { FLAME_BOX, FLAME_CORE, FLAME_OUTER } from './Flame';
import { useLoop } from './useLoop';

type AnimatedStyle = ComponentProps<typeof Animated.View>['style'];

// Not equal, so the layers drift apart and never look like a machine.
const OUTER_MS = 520;
const CORE_MS = 380;

// Three layers that stretch from the bottom, each at its own moment.
export function BurningFlame({ size }: { size: number }) {
  const outer = useLoop(true, OUTER_MS);
  const core = useLoop(true, CORE_MS);

  const outerStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: 1 + 0.07 * outer.value }, { scaleX: 1 - 0.035 * outer.value }],
  }));
  const middleStyle = useAnimatedStyle(() => ({ transform: [{ scale: 0.8 - 0.06 * outer.value }] }));
  const coreStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 - 0.14 * core.value }] }));

  return (
    <View style={{ width: size, height: (size * FLAME_BOX.height) / FLAME_BOX.width }}>
      <Layer style={outerStyle}>
        <Shape path={FLAME_OUTER} color="flame" />
      </Layer>
      <Layer style={middleStyle}>
        <Shape path={FLAME_OUTER} color="accent" />
      </Layer>
      <Layer style={coreStyle}>
        <Shape path={FLAME_CORE} color="flameCore" />
      </Layer>
    </View>
  );
}

function Layer({ style, children }: { style: AnimatedStyle; children: ReactNode }) {
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: '50% 100%' }, style]}>{children}</Animated.View>
  );
}

function Shape({ path, color }: { path: string; color: ColorName }) {
  const theme = useTheme();

  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${FLAME_BOX.width} ${FLAME_BOX.height}`}>
      <Path d={path} fill={theme[color]} />
    </Svg>
  );
}
