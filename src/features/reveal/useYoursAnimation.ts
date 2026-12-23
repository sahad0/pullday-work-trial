import { useWindowDimensions } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

import { useCardLean } from '@/components/useCardLean';

import { EASE_IN_OUT, LEAVE, tween, useCrossing } from './timing';

type TiltOptions = { enabled: boolean; width: number; height: number; showOff: SharedValue<number> };

// Beat 4, holding the card. It leans to the finger from the first touch.
// A special card first leans to both sides by itself.
export function useCardTilt({ enabled, width, height, showOff }: TiltOptions) {
  const still = useReducedMotion();
  const { leanTo, level, lean, tiltStyle } = useCardLean({ width, height, showOff });

  const gesture = usePanGesture({
    enabled: enabled && !still,
    minDistance: 1,
    onBegin: (event) => leanTo(event.x, event.y),
    onUpdate: (event) => leanTo(event.x, event.y),
    onFinalize: () => level(),
  });

  return { gesture, tiltStyle, lean };
}

const NEARLY_THERE = 0.6;

// Beat 4, the end. The card shrinks towards the Binder tab at the bottom right.
// The binder is opened a little before the end, so it appears while the card is still flying.
export function useHandOff(openBinder: () => void) {
  const { width, height } = useWindowDimensions();
  const still = useReducedMotion();
  const leave = useSharedValue(0);

  const start = () => {
    leave.value = tween(LEAVE, 1, EASE_IN_OUT);
  };
  useCrossing(leave, NEARLY_THERE, openBinder);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: interpolate(leave.value, [0, 0.7, 1], [1, 1, 0]),
    transform: still
      ? []
      : [
          { translateX: (width / 4) * leave.value },
          { translateY: height * 0.42 * leave.value },
          { scale: 1 - 0.85 * leave.value },
        ],
  }));

  const restStyle = useAnimatedStyle(() => ({ opacity: interpolate(leave.value, [0, 0.6], [1, 0], 'clamp') }));

  return { start, cardStyle, restStyle };
}
