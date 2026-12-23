import { useEffect } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';

import { CardBack, type CardBackVariant } from '@/components/CardBack';
import { PopIn } from '@/components/PopIn';
import { Blob, Burst } from '@/components/Shapes';
import { spacing } from '@/theme';
import { scale } from '@/utils/scale';

type CardProps = {
  back: CardBackVariant;
  order: number;
  x: number;
  y: number;
  angle: number;
  height: number;
};

// Back to front. x and y are parts of the art height, from the centre.
const CARDS: Omit<CardProps, 'height' | 'order'>[] = [
  { back: 'logo', x: -0.27, y: 0.08, angle: -26 },
  { back: 'sparkle', x: 0.27, y: 0.08, angle: 25 },
  { back: 'gold', x: 0, y: 0.01, angle: -3 },
];

// Springs skip to the end by themselves when reduced motion is on.
function FanCard({ back, order, x, y, angle, height }: CardProps) {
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
    <Animated.View style={[{ position: 'absolute' }, animatedStyle]}>
      <CardBack width={height * 0.31} variant={back} />
    </Animated.View>
  );
}

// Decoration only: a fan of face-down cards, one for each rarity. It shrinks away while the screen
// scrolls up for the keyboard.
export function LoginArt() {
  const window = useWindowDimensions();
  const height = Math.min(scale(320), window.height * 0.35);
  const keyboard = useReanimatedKeyboardAnimation();

  // Uses the height, because a floating keyboard is open but takes almost no room.
  const shrinkStyle = useAnimatedStyle(() => {
    const covered = interpolate(-keyboard.height.value, [80, 220], [0, 1], 'clamp');
    return { opacity: 1 - covered, transform: [{ scale: 1 - covered * 0.3 }] };
  });

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ height, alignItems: 'center', justifyContent: 'center' }, shrinkStyle]}
    >
      <View style={{ position: 'absolute', top: height * 0.03 }}>
        <Blob width={height * 1.22} />
      </View>
      {CARDS.map((card, index) => (
        <FanCard key={card.back} {...card} order={index} height={height} />
      ))}
      <PopIn delay={260} style={{ position: 'absolute', top: 0, right: -spacing.sm }}>
        <Burst width={height * 0.25} />
      </PopIn>
    </Animated.View>
  );
}
