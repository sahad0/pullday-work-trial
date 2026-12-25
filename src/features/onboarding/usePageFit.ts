import { useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import {
  useKeyboardHandler,
  useReanimatedKeyboardAnimation,
} from 'react-native-keyboard-controller';
import {
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { MIN_TOUCH, spacing } from '@/theme';

import { FRAME, MARK, PAGE } from './frames';
import { usePage } from './Page';

// The sign-in picture on the page.
export const PICTURE = { left: 22, top: 125, width: 368, height: 347 };
const PICTURE_BOTTOM = PICTURE.top + PICTURE.height;

// Where the page is on the screen, and how it makes room when the keyboard is open.
export function usePageFit(at: SharedValue<number>) {
  const { height: screenHeight } = useSafeAreaFrame();
  const { scale, left, top, toPage } = usePage();
  const insets = useSafeAreaInsets();
  const keyboard = useReanimatedKeyboardAnimation();
  const [formHeight, setFormHeight] = useState(0);

  const formBottom = insets.bottom + spacing.xxl;

  // The form has one place while the keyboard is open. A password keyboard is higher than the one of an email,
  // so the largest height so far is kept, and there is space for one more row of keys from the start.
  const room = useSharedValue(0);
  const keyboardOpen = useSharedValue(false);
  useKeyboardHandler(
    {
      onStart: ({ height }) => {
        'worklet';
        keyboardOpen.value = height > 0;
        const needed = height + spacing.lg;
        if (height > 0 && needed > room.value) room.value = needed + MIN_TOUCH;
      },
    },
    [],
  );
  const lift = useDerivedValue(
    () => Math.max(0, room.value - formBottom) * keyboard.progress.value,
  );
  const formStyle = useAnimatedStyle(() => ({
    // Never higher than the space above the keyboard. The fields scroll when they do not fit.
    maxHeight:
      screenHeight - insets.top - Math.max(formBottom, keyboardOpen.value ? room.value : 0),
    transform: [{ translateY: -lift.value }],
  }));

  // The word stays above the form. It moves up first, and gets smaller when it reaches the top.
  const formTop = useDerivedValue(() =>
    withTiming(screenHeight - formBottom - formHeight, { duration: 200 }),
  );
  const shrinkStyle = useAnimatedStyle(() => {
    const signingIn = interpolate(
      at.value,
      [FRAME.home, FRAME.signIn, FRAME.between],
      [0, 1, 0],
      'clamp',
    );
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

  const origin: [number, number, number] = [PICTURE.left, PICTURE_BOTTOM, 0];

  return {
    // The two views of the picture: the page, and inside it what the keyboard makes smaller.
    page: {
      ...PAGE,
      position: 'absolute',
      left,
      top,
      transformOrigin: 'top left',
      transform: [{ scale }],
    } as const,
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
