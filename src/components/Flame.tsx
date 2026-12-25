import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme';

import { useLoop } from './useLoop';

const BOX = { width: 310, height: 368 };
const OUTER =
  'M167 0C195 62 310 128 310 234C310 318 245 368 155 368C60 368 0 312 0 236C0 165 48 118 100 91C88 125 98 155 122 155C158 155 180 100 167 0Z';
const CORE =
  'M172 213C165 245 170 275 195 275C222 275 227 240 220 208C248 230 264 252 264 283C264 323 233 349 195 349C155 349 125 322 125 285C125 253 145 230 172 213Z';

const BREATH_MS = 2800;
const SETTLE_MS = 700; // Still at first, so nothing jumps where one screen takes over from another.

// How far each layer moves, at most. The scales are parts of its own size.
const OUTER_SWAY_DEG = 1.2;
const OUTER_SWELL = 0.035; // taller
const OUTER_NARROW = 0.015; // and thinner at the same time
const CORE_SWAY_DEG = 1.5;
const CORE_SWELL = 0.04;

export const flameHeight = (size: number) => (size * BOX.height) / BOX.width;

type Props = {
  size: number;
  // false: it does not move. For a flame that cannot be seen yet, or is too small for its movement to be seen:
  // moving costs the same at every size.
  lit?: boolean;
};

// The flame of the streak, everywhere. Two drawings that never change, and only their views move, so all
// of it runs on the UI thread. One loop drives both: `breath` swells once each time and `sway` goes to
// both sides. The core uses them the other way round, so the two layers are never in step.
export function Flame({ size, lit = true }: Props) {
  const theme = useTheme();
  const loop = useLoop(lit, BREATH_MS, SETTLE_MS);

  const outerStyle = useAnimatedStyle(() => {
    const breath = Math.sin(Math.PI * loop.value);
    const sway = Math.sin(2 * Math.PI * loop.value);
    return {
      transform: [
        { rotate: `${OUTER_SWAY_DEG * sway}deg` },
        { scaleX: 1 - OUTER_NARROW * breath },
        { scaleY: 1 + OUTER_SWELL * breath },
      ],
    };
  });
  const coreStyle = useAnimatedStyle(() => {
    const breath = Math.sin(Math.PI * loop.value);
    const sway = Math.sin(2 * Math.PI * loop.value);
    return {
      transform: [{ rotate: `${CORE_SWAY_DEG * breath}deg` }, { scaleY: 1 + CORE_SWELL * sway }],
    };
  });

  return (
    <View style={{ width: size, height: flameHeight(size) }}>
      <Layer path={OUTER} color={theme.flame} style={outerStyle} />
      <Layer path={CORE} color={theme.flameCore} style={coreStyle} />
    </View>
  );
}

type LayerProps = {
  path: string;
  color: string;
  style: ComponentProps<typeof Animated.View>['style'];
};

// It stands on the ground: every movement starts at the middle of the bottom.
function Layer({ path, color, style }: LayerProps) {
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: '50% 100%' }, style]}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${BOX.width} ${BOX.height}`}>
        <Path d={path} fill={color} />
      </Svg>
    </Animated.View>
  );
}
