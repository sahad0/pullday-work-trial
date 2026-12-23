import { useEffect } from 'react';
import { useWindowDimensions } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import {
  cancelAnimation,
  Easing,
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import type { Rarity } from '@/api/contract';
import { EASE_OUT } from '@/theme';

import { along, gradeOnRelease } from './swipeRules';

const FLY_OUT_MS = { min: 150, max: 350 };
const FADE_OUT_MS = 150; // Instead of flying, with reduced motion on.
const NEXT_CARD_DELAY_MS = 500; // The result is alone on the screen for this long.
const NEXT_CARD_MS = 250;
const NUDGE = 45;
const NUDGE_DELAY_MS = 700;
const NUDGE_STEP_MS = 350;
const DOWN_RESISTANCE = 0.35;
const REST_ANGLE = 1.7;
const DEGREES_PER_DP = 0.06;

type Options = {
  cardIndex: number;
  nudge: boolean; // show a new user the three ways, once
  onGraded: (cardIndex: number, guess: Rarity) => void;
};

// Everything that moves the top card. It runs on the UI thread, so it stays smooth while React works.
export function useSwipeCard({ cardIndex, nudge, onGraded }: Options) {
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();

  const index = useSharedValue(cardIndex);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const touchX = useSharedValue(0);
  const touchY = useSharedValue(0);
  const shown = useSharedValue(1);

  // A throw becomes final only when the card has left the screen. Until then a touch cancels the
  // animation, `finished` is false, and nothing is graded.
  const throwCard = (guess: Rarity, velocityX: number, velocityY: number) => {
    'worklet';
    const thrownIndex = index.value;
    const land = (finished?: boolean) => {
      'worklet';
      if (finished) scheduleOnRN(onGraded, thrownIndex, guess);
    };

    if (reducedMotion) {
      shown.value = withTiming(0, { duration: FADE_OUT_MS, reduceMotion: ReduceMotion.Never }, land);
      return;
    }

    // The card keeps the speed of the flick, so there is no jump when the finger lets go.
    const exit = guess === 'holo' ? height * 0.8 : width;
    const left = exit - along(guess, x.value, y.value);
    const speed = Math.max(along(guess, velocityX, velocityY), 1);
    const duration = Math.min(FLY_OUT_MS.max, Math.max(FLY_OUT_MS.min, (left / speed) * 1000));
    const drift = duration / 1000;
    const toX = guess === 'holo' ? x.value + velocityX * drift : along(guess, 1, 0) * exit;
    const toY = guess === 'holo' ? -exit : y.value + velocityY * drift;

    shown.value = 1;
    x.value = withTiming(toX, { duration, easing: Easing.linear }, land);
    y.value = withTiming(toY, { duration, easing: Easing.linear });
  };

  const returnToMiddle = (velocityX: number, velocityY: number) => {
    'worklet';
    x.value = withSpring(0, { duration: 400, dampingRatio: 0.8, velocity: velocityX });
    y.value = withSpring(0, { duration: 400, dampingRatio: 0.8, velocity: velocityY });
  };

  const showNextCard = (nextIndex: number) => {
    'worklet';
    if (index.value === nextIndex) return;
    index.value = nextIndex;
    x.value = 0;
    y.value = 0;
    shown.value = 0;
    shown.value = withDelay(
      NEXT_CARD_DELAY_MS,
      withTiming(1, { duration: NEXT_CARD_MS, easing: EASE_OUT, reduceMotion: ReduceMotion.Never }),
      ReduceMotion.Never,
    );
  };

  useEffect(() => {
    scheduleOnUI(showNextCard, cardIndex);
  }, [cardIndex]);

  useEffect(() => {
    if (!nudge || reducedMotion) return;
    const lean = (to: number) => withTiming(to, { duration: NUDGE_STEP_MS, easing: Easing.inOut(Easing.quad) });
    x.value = withDelay(NUDGE_DELAY_MS, withSequence(lean(-NUDGE), lean(NUDGE), lean(0)));
    y.value = withDelay(NUDGE_DELAY_MS + 3 * NUDGE_STEP_MS, withSequence(lean(-NUDGE), lean(0)));
  }, []);

  const gesture = usePanGesture({
    minDistance: 1,
    // A finger down stops the card where it is, also in the middle of a throw.
    onBegin: ({ absoluteX, absoluteY }) => {
      cancelAnimation(x);
      cancelAnimation(y);
      shown.value = 1;
      startX.value = x.value;
      startY.value = y.value > 0 ? y.value / DOWN_RESISTANCE : y.value;
      touchX.value = absoluteX;
      touchY.value = absoluteY;
    },
    // translationX counts from the first movement, not from the touch. Without that first bit the
    // card stays behind the finger.
    onActivate: ({ absoluteX, absoluteY }) => {
      startX.value += absoluteX - touchX.value;
      startY.value += absoluteY - touchY.value;
    },
    onUpdate: (event) => {
      x.value = startX.value + event.translationX;
      const nextY = startY.value + event.translationY;
      y.value = nextY > 0 ? nextY * DOWN_RESISTANCE : nextY;
    },
    onDeactivate: ({ canceled, velocityX, velocityY }) => {
      if (canceled) return;
      const guess = gradeOnRelease(x.value, y.value, velocityX, velocityY);
      if (guess) throwCard(guess, velocityX, velocityY);
      else returnToMiddle(velocityX, velocityY);
    },
    // Canceled: a tap without a drag, or the system took the touch away. Neither is a grade.
    onFinalize: ({ canceled }) => {
      if (canceled) returnToMiddle(0, 0);
    },
  });

  const moveStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.value },
      { translateY: y.value },
      { rotate: `${REST_ANGLE + (reducedMotion ? 0 : x.value * DEGREES_PER_DP)}deg` },
    ],
  }));

  const appearStyle = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [{ scale: reducedMotion ? 1 : interpolate(shown.value, [0, 1], [0.92, 1]) }],
  }));

  // The buttons throw the card the same way a finger does.
  const grade = (guess: Rarity) => scheduleOnUI(throwCard, guess, 0, 0);

  return { gesture, grade, x, y, moveStyle, appearStyle };
}

export type SwipeCardState = ReturnType<typeof useSwipeCard>;
