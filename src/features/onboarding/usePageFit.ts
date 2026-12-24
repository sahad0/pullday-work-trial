import { useCallback, useState } from 'react';
import { useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import {
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MIN_TOUCH, spacing } from '@/theme';

import { FRAME, MARK, PAGE, type Pose } from './frames';

// The sign-in picture on the page.
export const PICTURE = { left: 22, top: 125, width: 368, height: 347 };
const PICTURE_BOTTOM = PICTURE.top + PICTURE.height;
const KEYBOARD_GAP = 16;

// Where the page is on the screen, and how it makes room when the keyboard is open.
export function usePageFit(at: SharedValue<number>) {
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const keyboard = useReanimatedKeyboardAnimation();
  const [formHeight, setFormHeight] = useState(0);

  // The whole page is visible on every screen, in the middle.
  const scale = Math.min(window.width / PAGE.width, window.height / PAGE.height);
  const left = (window.width - PAGE.width * scale) / 2;
  const top = (window.height - PAGE.height * scale) / 2;
  const formBottom = insets.bottom + spacing.xxl;

  const lift = useDerivedValue(() => Math.max(0, -keyboard.height.value + KEYBOARD_GAP - formBottom));
  const formStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -lift.value }] }));

  // The word stays above the form. It moves up first, and gets smaller when it reaches the top.
  const formTop = useDerivedValue(() => withTiming(window.height - formBottom - formHeight, { duration: 200 }));
  const shrinkStyle = useAnimatedStyle(() => {
    const signingIn = interpolate(at.value, [FRAME.home, FRAME.signIn, FRAME.between], [0, 1, 0], 'clamp');
    const lowest = (formTop.value - lift.value - spacing.lg - top) / scale;
    const highest = (insets.top + spacing.sm - top) / scale;
    const size = Math.max(0, Math.min(1, (lowest - highest) / PICTURE.height));
    return {
      transform: [
        { translateY: Math.min(0, lowest - PICTURE_BOTTOM) * signingIn },
        { scale: 1 - (1 - size) * signingIn },
      ],
    };
  });

  // From a place on the screen to a place on the page.
  const toPage = useCallback(
    ({ x, y, size, ...rest }: Pose): Pose => ({
      ...rest,
      x: (x - left) / scale,
      y: (y - top) / scale,
      size: size / scale,
    }),
    [left, top, scale],
  );

  const origin: [number, number, number] = [PICTURE.left, PICTURE_BOTTOM, 0];

  return {
    // The two views of the picture: the page, and inside it what the keyboard makes smaller.
    page: { ...PAGE, position: 'absolute', left, top, transformOrigin: 'top left', transform: [{ scale }] } as const,
    pictureStyle: [{ flex: 1, transformOrigin: origin }, shrinkStyle],
    formBottom,
    formStyle,
    onFormLayout: (event: LayoutChangeEvent) => setFormHeight(event.nativeEvent.layout.height),
    scale,
    // The middle of Skip is on the line of the marks.
    skipTop: Math.max(insets.top, top + MARK.y * scale - MIN_TOUCH / 2),
    toPage,
  };
}
