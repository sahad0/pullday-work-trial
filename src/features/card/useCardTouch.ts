import { useEffect } from 'react';
import { usePanGesture } from 'react-native-gesture-handler';
import { Easing, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { CARD_RATIO } from '@/components/BlankCard';
import { useCardLean } from '@/components/useCardLean';
import { playHaptics } from '@/utils/playHaptics';

import { DRAG_START } from './dragStart';

const SHEEN_MS = 900;

type Options = {
  width: number;
  ready: boolean; // the card is in its place
  shines: boolean;
};

export type CardTouch = ReturnType<typeof useCardTouch>;

// What the card does in its place. It tilts to a finger that moves sideways first. Over a card that `shines` one
// band of light passes, once.
export function useCardTouch({ width, ready, shines }: Options) {
  const still = useReducedMotion();
  const { leanTo, level, lean, tiltStyle } = useCardLean({ width, height: width / CARD_RATIO });
  const sheen = useSharedValue(0); // 1 when the band of light has passed

  const gesture = usePanGesture({
    enabled: ready && !still,
    activeOffsetX: DRAG_START,
    failOffsetY: DRAG_START,
    onActivate: (event) => leanTo(event.x, event.y),
    onUpdate: (event) => leanTo(event.x, event.y),
    onFinalize: () => level(),
  });

  useEffect(() => {
    if (!ready || !shines || still) return;
    playHaptics(['light']);
    sheen.value = withTiming(1, { duration: SHEEN_MS, easing: Easing.linear });
  }, [ready, shines, still, sheen]);

  return { gesture, tiltStyle, lean, sheen };
}
