import { useEffect } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';

import type { CardBackVariant } from '@/components/CardBack';
import { ThickCard } from '@/components/ThickCard';
import { splashLeft } from '@/utils/splashLeft';

type Props = { back: CardBackVariant; width: number; x: number; y: number; angle: number; delay: number; still?: boolean };

// A card that slides from the middle to its place and tilts on the way. With `still` it is already there.
export function TiltedCard({ back, width, x, y, angle, delay, still = false }: Props) {
  const shown = useSharedValue(still ? 1 : 0);

  useEffect(() => {
    if (!still) shown.value = withDelay(splashLeft() + delay, withSpring(1, { duration: 450, dampingRatio: 0.6 }));
  }, [shown, delay, still]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, shown.value * 2),
    transform: [
      { translateX: x * shown.value },
      { translateY: y + (1 - shown.value) * 60 },
      { rotate: `${angle * shown.value}deg` },
    ],
  }));

  return (
    <Animated.View style={[{ position: 'absolute', top: 0 }, animatedStyle]}>
      <ThickCard width={width} back={back} />
    </Animated.View>
  );
}
