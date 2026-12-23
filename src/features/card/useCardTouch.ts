import { useEffect } from 'react';
import { usePanGesture } from 'react-native-gesture-handler';
import {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { CARD_RATIO } from '@/components/BlankCard';
import { useCardLean } from '@/components/useCardLean';
import { playHaptics } from '@/utils/playHaptics';

const SHAPE_SHIFT = 6; // dp
const SHEEN_MS = 900;

type Options = {
  width: number;
  ready: boolean; // the card is in its place
  shines: boolean;
};

export type CardTouch = ReturnType<typeof useCardTouch>;

// What the card does in its place. It tilts to the finger, and the giant shape moves a little the other
// way, so it looks further back. Over a card that `shines` one band of light passes, once.
export function useCardTouch({ width, ready, shines }: Options) {
  const still = useReducedMotion();
  const { leanTo, level, lean, leanY, tiltStyle } = useCardLean({ width, height: width / CARD_RATIO });
  const sheen = useSharedValue(0); // 1 when the band of light has passed

  const gesture = usePanGesture({
    enabled: ready && !still,
    onActivate: (event) => leanTo(event.x, event.y),
    onUpdate: (event) => leanTo(event.x, event.y),
    onFinalize: () => level(),
  });

  useEffect(() => {
    if (!ready || !shines || still) return;
    playHaptics(['light']);
    sheen.value = withTiming(1, { duration: SHEEN_MS, easing: Easing.linear });
  }, [ready, shines, still, sheen]);

  const shiftStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -SHAPE_SHIFT * lean.value }, { translateY: -SHAPE_SHIFT * leanY.value }],
  }));

  return { gesture, tiltStyle, shiftStyle, lean, sheen };
}
