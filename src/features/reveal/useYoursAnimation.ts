import { useWindowDimensions } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import {
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';

import { EASE_IN_OUT, LEAVE, tween, useCrossing } from './timing';

const MAX_DEGREES = 11;
const PERSPECTIVE = 700;
const FOLLOW = { duration: 180, dampingRatio: 1 };
const LEVEL = { duration: 900, dampingRatio: 0.5 };

const SHOW_OFF = 0.75; // part of the largest tilt

type TiltOptions = { enabled: boolean; width: number; height: number; showOff: SharedValue<number> };

// Beat 4, holding the card. It leans to the finger, as if pressed there, and springs back level.
// A special card first leans to both sides by itself.
export function useCardTilt({ enabled, width, height, showOff }: TiltOptions) {
  const still = useReducedMotion();
  // Where the finger is, from the middle of the card: -1 is one edge and 1 is the other.
  const tiltX = useSharedValue(0);
  const tiltY = useSharedValue(0);

  // A spring and not the bare position, so the card does not jump when it is first touched.
  const leanTo = (touchX: number, touchY: number) => {
    'worklet';
    const fromMiddle = (at: number, size: number) => Math.max(-1, Math.min(1, (at / size) * 2 - 1));
    tiltX.value = withSpring(fromMiddle(touchX, width), FOLLOW);
    tiltY.value = withSpring(fromMiddle(touchY, height), FOLLOW);
  };

  const gesture = usePanGesture({
    enabled: enabled && !still,
    minDistance: 1,
    onBegin: (event) => leanTo(event.x, event.y),
    onUpdate: (event) => leanTo(event.x, event.y),
    onFinalize: () => {
      tiltX.value = withSpring(0, LEVEL);
      tiltY.value = withSpring(0, LEVEL);
    },
  });

  // To one side, to the other and back to level, while `showOff` goes from 0 to 1.
  const lean = useDerivedValue(() => tiltX.value + SHOW_OFF * Math.sin(showOff.value * 2 * Math.PI));

  const tiltStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: PERSPECTIVE },
      { rotateX: `${-tiltY.value * MAX_DEGREES}deg` },
      { rotateY: `${lean.value * MAX_DEGREES}deg` },
    ],
  }));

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
