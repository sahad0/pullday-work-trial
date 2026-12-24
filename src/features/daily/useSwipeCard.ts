import { useEffect } from 'react';
import { useWindowDimensions } from 'react-native';
import { usePanGesture } from 'react-native-gesture-handler';
import {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import type { Rarity } from '@/api/contract';

import { along, gradeOnRelease } from './swipeRules';

const FLY_OUT_MS = { min: 150, max: 350 };
const FADE_OUT_MS = 150; // Instead of flying, with reduced motion on.
const NUDGE = 45;
const NUDGE_DELAY_MS = 700;
const NUDGE_STEP_MS = 350;
const DOWN_RESISTANCE = 0.35;
const DEGREES_PER_DP = 0.13;
const MAX_ANGLE = 24;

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
  const shown = useSharedValue(1); // Only below 1 while a card fades out with reduced motion.
  const flying = useSharedValue(false); // from the throw until the next card is on top
  const handShown = useSharedValue(0); // 1 while the hand shows a new user the three ways

  // A throw becomes final only when the card has left the screen. Until then a touch cancels the
  // animation, `finished` is false, and nothing is graded.
  const throwCard = (guess: Rarity, velocityX: number, velocityY: number) => {
    'worklet';
    const thrownIndex = index.value;
    const land = (finished?: boolean) => {
      'worklet';
      if (finished) scheduleOnRN(onGraded, thrownIndex, guess);
    };
    flying.value = true;
    handShown.value = withTiming(0, { duration: FADE_OUT_MS });

    if (reducedMotion) {
      shown.value = withTiming(0, { duration: FADE_OUT_MS, reduceMotion: ReduceMotion.Never }, (finished) => {
        // Back to the middle while nothing is seen. Else the next touch starts from where this card was dropped.
        if (finished) x.value = y.value = 0;
        land(finished);
      });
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

    // Only the axis that leaves the screen can say that the card has landed. The other one may have nowhere
    // to go, and Reanimated then calls it finished at once.
    shown.value = 1;
    x.value = withTiming(toX, { duration, easing: Easing.linear }, guess === 'holo' ? undefined : land);
    y.value = withTiming(toY, { duration, easing: Easing.linear }, guess === 'holo' ? land : undefined);
  };

  const returnToMiddle = (velocityX: number, velocityY: number) => {
    'worklet';
    flying.value = false;
    x.value = withSpring(0, { duration: 400, dampingRatio: 0.8, velocity: velocityX });
    y.value = withSpring(0, { duration: 400, dampingRatio: 0.8, velocity: velocityY });
  };

  // The card behind is in the middle by now, so it only has to become the one the finger moves.
  const showNextCard = (nextIndex: number) => {
    'worklet';
    if (index.value === nextIndex) return;
    index.value = nextIndex;
    flying.value = false;
    x.value = 0;
    y.value = 0;
    shown.value = 1;
  };

  useEffect(() => {
    scheduleOnUI(showNextCard, cardIndex);
  }, [cardIndex]);

  useEffect(() => {
    if (!nudge || reducedMotion) return;
    const lean = (to: number) => withTiming(to, { duration: NUDGE_STEP_MS, easing: Easing.inOut(Easing.quad) });
    x.value = withDelay(NUDGE_DELAY_MS, withSequence(lean(-NUDGE), lean(NUDGE), lean(0)));
    y.value = withDelay(NUDGE_DELAY_MS + 3 * NUDGE_STEP_MS, withSequence(lean(-NUDGE), lean(0)));
    handShown.value = withSequence(
      withDelay(NUDGE_DELAY_MS / 2, withTiming(1, { duration: NUDGE_STEP_MS })),
      withDelay(5 * NUDGE_STEP_MS, withTiming(0, { duration: NUDGE_STEP_MS })),
    );
  }, []);

  const gesture = usePanGesture({
    minDistance: 1,
    // A finger down stops the card where it is, also in the middle of a throw.
    onBegin: ({ absoluteX, absoluteY }) => {
      cancelAnimation(x);
      cancelAnimation(y);
      shown.value = 1;
      handShown.value = withTiming(0, { duration: FADE_OUT_MS });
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

  const angle = useDerivedValue(() =>
    reducedMotion ? 0 : Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, x.value * DEGREES_PER_DP)),
  );

  // The buttons throw the card the same way a finger does. While a card is still flying a press does nothing:
  // it must not change that grade, and the next card is not on top yet.
  const pressGrade = (guess: Rarity) => {
    'worklet';
    if (!flying.value) throwCard(guess, 0, 0);
  };
  const grade = (guess: Rarity) => scheduleOnUI(pressGrade, guess);

  return { gesture, grade, index, x, y, angle, shown, handShown };
}

export type SwipeCardState = ReturnType<typeof useSwipeCard>;
