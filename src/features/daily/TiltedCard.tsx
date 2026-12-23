import { Image } from 'expo-image';
import { useEffect } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';

import { CARD_RATIO } from '@/components/BlankCard';

type Props = { source: number; width: number; x: number; y: number; angle: number; delay: number };

// A card that slides from the middle to its place and tilts on the way.
export function TiltedCard({ source, width, x, y, angle, delay }: Props) {
  const shown = useSharedValue(0);

  useEffect(() => {
    shown.value = withDelay(delay, withSpring(1, { duration: 450, dampingRatio: 0.6 }));
  }, [shown, delay]);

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
      <Image
        source={source}
        accessible={false}
        contentFit="cover"
        style={{ width, aspectRatio: CARD_RATIO, borderRadius: width * 0.04 }}
      />
    </Animated.View>
  );
}
