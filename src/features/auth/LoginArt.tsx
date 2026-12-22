import { useEffect } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';

import { Blob, Burst, Sparkle } from '@/components/Shapes';
import { spacing, useTheme, type ColorName } from '@/theme';
import { scale } from '@/utils/scale';

type CardProps = {
  color: ColorName;
  order: number;
  x: number;
  y: number;
  angle: number;
  height: number;
};

// Back to front. x and y are parts of the art height, from the centre.
const CARDS: Omit<CardProps, 'height' | 'order'>[] = [
  { color: 'peach', x: -0.27, y: 0.07, angle: -24 },
  { color: 'violet', x: 0.22, y: 0.05, angle: 17 },
  { color: 'accent', x: -0.14, y: 0.02, angle: -12 },
  { color: 'primary', x: 0.04, y: 0, angle: 4 },
];

// Springs skip to the end by themselves when reduced motion is on.
function FanCard({ color, order, x, y, angle, height }: CardProps) {
  const theme = useTheme();
  const spread = useSharedValue(0);

  useEffect(() => {
    spread.value = withDelay(order * 60, withSpring(1, { duration: 300, dampingRatio: 0.6 }));
  }, [spread, order]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, spread.value * 3),
    transform: [
      { translateX: x * height * spread.value },
      { translateY: y * height + (1 - spread.value) * 40 },
      { rotate: `${angle * spread.value}deg` },
    ],
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          width: height * 0.48,
          height: height * 0.66,
          borderRadius: height * 0.08,
          backgroundColor: theme[color],
        },
        animatedStyle,
      ]}
    />
  );
}

// Decoration only: a fan of blank cards. It shrinks away while the screen scrolls up for the keyboard.
export function LoginArt() {
  const window = useWindowDimensions();
  const height = Math.min(scale(320), window.height * 0.35);
  const keyboard = useReanimatedKeyboardAnimation();
  const pop = useSharedValue(0);

  useEffect(() => {
    pop.value = withDelay(260, withSpring(1, { duration: 250, dampingRatio: 0.5 }));
  }, [pop]);

  // Uses the height, because a floating keyboard is open but takes almost no room.
  const shrinkStyle = useAnimatedStyle(() => {
    const covered = interpolate(-keyboard.height.value, [80, 220], [0, 1], 'clamp');
    return { opacity: 1 - covered, transform: [{ scale: 1 - covered * 0.3 }] };
  });
  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const starStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: height * 0.04 }, { scale: pop.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[{ height, alignItems: 'center', justifyContent: 'center' }, shrinkStyle]}
    >
      <View style={{ position: 'absolute', top: height * 0.03 }}>
        <Blob width={height * 1.22} />
      </View>
      {CARDS.map((card, index) => (
        <FanCard key={card.color} {...card} order={index} height={height} />
      ))}
      <Animated.View style={[{ position: 'absolute' }, starStyle]}>
        <Sparkle width={height * 0.3} />
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', top: 0, right: -spacing.sm }, popStyle]}>
        <Burst width={height * 0.25} />
      </Animated.View>
    </Animated.View>
  );
}
