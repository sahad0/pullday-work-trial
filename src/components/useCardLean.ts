import {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';

const MAX_DEGREES = 11;
const PERSPECTIVE = 700;
const FOLLOW = { duration: 180, dampingRatio: 1 };
const LEVEL = { duration: 900, dampingRatio: 0.5 };
const SHOW_OFF = 0.75; // part of the largest tilt

type Options = {
  width: number;
  height: number;
  showOff?: SharedValue<number>; // from 0 to 1, the card leans to both sides once by itself
};

// A card that leans to the finger, as if pressed there, and springs back level. The reveal and the
// card page each have their own gesture that calls `leanTo` and `level`.
export function useCardLean({ width, height, showOff }: Options) {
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

  const level = () => {
    'worklet';
    tiltX.value = withSpring(0, LEVEL);
    tiltY.value = withSpring(0, LEVEL);
  };

  // To one side, to the other and back to level, while `showOff` goes from 0 to 1.
  const lean = useDerivedValue(
    () => tiltX.value + (showOff ? SHOW_OFF * Math.sin(showOff.value * 2 * Math.PI) : 0),
  );

  const tiltStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: PERSPECTIVE },
      { rotateX: `${-tiltY.value * MAX_DEGREES}deg` },
      { rotateY: `${lean.value * MAX_DEGREES}deg` },
    ],
  }));

  return { leanTo, level, lean, leanY: tiltY, tiltStyle };
}
