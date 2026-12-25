import { useEffect } from 'react';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

import type { CardBackVariant } from '@/components/CardBack';
import { ThickCard } from '@/components/ThickCard';
import { splashLeft } from '@/utils/splashLeft';

const FIRST_MS = 120;
const STEP_MS = 70;

type Props = {
  back: CardBackVariant;
  width: number;
  x: number;
  y: number;
  angle: number;
  order: number;
  still?: boolean;
};

// A card that slides from the middle to its place and tilts on the way. With `still` it is already there.
// `order` makes the cards come one by one.
export function TiltedCard({ back, width, x, y, angle, order, still = false }: Props) {
  const shown = useSharedValue(still ? 1 : 0);

  useEffect(() => {
    if (!still)
      shown.value = withDelay(
        splashLeft() + FIRST_MS + order * STEP_MS,
        withSpring(1, { duration: 450, dampingRatio: 0.6 }),
      );
  }, [shown, order, still]);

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
