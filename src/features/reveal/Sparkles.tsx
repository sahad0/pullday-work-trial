import type { ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useReducedMotion, type SharedValue } from 'react-native-reanimated';

import type { Rarity } from '@/api/contract';
import { RARITY_EFFECTS } from '@/components/rarityEffects';
import { Sparkle } from '@/components/Shapes';
import { useLoop } from '@/components/useLoop';
import type { ColorName } from '@/theme';

import { LOOP } from './timing';

// All places are measured from the middle of the card, on a screen 412 wide, times `unit`.
type Spot = { x: number; y: number; size: number };

// The two of the design, always beside the card.
const RESTING: Spot[] = [
  { x: -162, y: -160, size: 39 },
  { x: 171, y: 69, size: 33 },
];
const OUT_OF_PHASE_MS = 400;

type RestingProps = { unit: number; shown: SharedValue<number>; twinkling: boolean };

export function RestingSparkles({ unit, shown, twinkling }: RestingProps) {
  return RESTING.map((spot, index) => (
    <TwinklingSparkle
      key={index}
      spot={spot}
      unit={unit}
      shown={shown}
      twinkling={twinkling}
      delay={index * OUT_OF_PHASE_MS}
    />
  ));
}

type TwinklingProps = RestingProps & { spot: Spot; delay: number };

function TwinklingSparkle({ spot, unit, shown, twinkling, delay }: TwinklingProps) {
  const twinkle = useLoop(twinkling, LOOP.twinkle, delay);
  const style = useAnimatedStyle(() => ({
    opacity: shown.value * (1 - 0.6 * twinkle.value),
    transform: [{ scale: 1 - 0.25 * twinkle.value }],
  }));

  return (
    <At spot={spot} unit={unit}>
      <Animated.View style={style}>
        <Sparkle width={spot.size * unit} color="accent" />
      </Animated.View>
    </At>
  );
}

// Around the corners of the card. A rarer card uses more of them, in this order.
const CORNERS: Spot[] = [
  { x: 134, y: -196, size: 28 },
  { x: -138, y: 186, size: 26 },
  { x: -112, y: -218, size: 20 },
  { x: 118, y: 212, size: 22 },
  { x: 156, y: -150, size: 16 },
  { x: -158, y: 136, size: 17 },
  { x: -84, y: 224, size: 15 },
  { x: 88, y: -226, size: 15 },
];
const STAGGER = 0.12; // Parts of one wave.
const POP = 0.55;

type CornerProps = { rarity: Rarity; unit: number; progress: SharedValue<number> };

// They pop one after the other when the front is seen, and are gone again. In `progress` every whole
// number is one wave.
export function CornerSparkles({ rarity, unit, progress }: CornerProps) {
  if (useReducedMotion()) return null;

  const { sparkles, accent } = RARITY_EFFECTS[rarity];
  const starts = sparkles.flatMap((count, wave) => Array.from({ length: count }, (_, index) => wave + index * STAGGER));

  return starts.map((start, index) => (
    <PoppingSparkle key={index} spot={CORNERS[index]} unit={unit} color={accent} progress={progress} start={start} />
  ));
}

type PoppingProps = { spot: Spot; unit: number; color: ColorName; progress: SharedValue<number>; start: number };

function PoppingSparkle({ spot, unit, color, progress, start }: PoppingProps) {
  const style = useAnimatedStyle(() => {
    const time = interpolate(progress.value, [start, start + POP], [0, 1], 'clamp');
    return {
      opacity: interpolate(time, [0, 0.25, 0.6, 1], [0, 1, 1, 0]),
      transform: [{ scale: interpolate(time, [0, 0.35, 0.5, 1], [0.3, 1.15, 1, 0.7]) }],
    };
  });

  return (
    <At spot={spot} unit={unit}>
      <Animated.View style={style}>
        <Sparkle width={spot.size * unit} color={color} />
      </Animated.View>
    </At>
  );
}

function At({ spot, unit, children }: { spot: Spot; unit: number; children: ReactNode }) {
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', transform: [{ translateX: spot.x * unit }, { translateY: spot.y * unit }] }}
    >
      {children}
    </View>
  );
}
