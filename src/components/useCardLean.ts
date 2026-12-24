import {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

const MAX_DEGREES = 11;
const PERSPECTIVE = 700;
const FOLLOW = { duration: 180, dampingRatio: 1 };
const LEVEL = { duration: 900, dampingRatio: 0.5 };

type Options = {
  width: number;
  height: number;
};

// A card that leans to the finger, as if pressed there, and springs back level. The reveal and the
// card page each have their own gesture that calls `leanTo` and `level`.
export function useCardLean({ width, height }: Options) {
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

  const tiltStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: PERSPECTIVE },
      { rotateX: `${-tiltY.value * MAX_DEGREES}deg` },
      { rotateY: `${tiltX.value * MAX_DEGREES}deg` },
    ],
  }));

  return { leanTo, level, lean: tiltX, tiltStyle };
}
