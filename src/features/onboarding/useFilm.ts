import { useEffect, useEffectEvent, useRef, useState } from 'react';
import {
  Easing,
  ReduceMotion,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type EasingFunction,
  type EasingFunctionFactory,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { completeFlight, completeOnboarding, useSessionStatus } from '@/features/auth/session';
import { EASE_OUT } from '@/theme';

import { FRAME } from './frames';

// Step 0 is signing in. Steps 1 to 3 explain the game.
const STEP_FRAMES = [FRAME.signIn, FRAME.eight, FRAME.swipe, FRAME.win];
const LAST_STEP = STEP_FRAMES.length - 1;

const OPENING_MS = 1200; // From signing in to step 1. It passes the "between" frame half way.
const STEP_MS = 750;
const CLOSING_MS = 600;
const FLIGHT_MS = 600; // From signing in straight to Today.
const COPY_MS = 140;
const VEIL_MS = 180;
const SOFT = Easing.inOut(Easing.cubic);

// Knows the step, and plays the film to it.
export function useFilm() {
  const status = useSessionStatus();
  const reducedMotion = useReducedMotion();
  // Opened again in the middle of the introduction: it starts at step 1.
  const [step, setStep] = useState(status === 'onboarding' ? 1 : 0);
  const at = useSharedValue(STEP_FRAMES[step]);
  const veil = useSharedValue(1); // The opacity of everything. Only reduced motion uses it.

  const todayCopy = useSharedValue(0); // The opacity of the first picture of Today, at the end of the flight.
  const flying = useRef(false);
  // While the picture moves, more taps do nothing. Otherwise a double tap skips a page.
  const moving = useRef(false);
  const stopMoving = () => {
    moving.current = false;
  };

  const playTo = (
    frame: number,
    duration: number,
    easing: EasingFunction | EasingFunctionFactory,
  ) => {
    'worklet';
    // Not finished means that a newer move took over.
    if (!reducedMotion) {
      at.value = withTiming(frame, { duration, easing }, (finished) => {
        if (finished) scheduleOnRN(stopMoving);
      });
      return;
    }
    // Nothing travels: fade out, change the picture, fade in.
    const fade = { duration: VEIL_MS, reduceMotion: ReduceMotion.Never };
    veil.value = withTiming(0, fade, (finished) => {
      if (!finished) return;
      at.value = frame;
      veil.value = withTiming(1, fade, (shown) => {
        if (shown) scheduleOnRN(stopMoving);
      });
    });
  };

  const startStep = (next: number) => {
    setStep(next);
    moving.current = true;
  };
  const goTo = (next: number, duration: number) => {
    startStep(next);
    playTo(STEP_FRAMES[next], duration, SOFT);
  };

  const followStatus = useEffectEvent(() => {
    if (status === 'onboarding' && step === 0) goTo(1, OPENING_MS);
    // The server ended the session during the introduction or the flight.
    if (status === 'signedOut' && (step > 0 || flying.current)) {
      flying.current = false;
      todayCopy.value = 0;
      goTo(0, OPENING_MS);
    }
  });
  // The status comes from the session, outside React, and its change starts the film. The step is where the
  // user is in the film, so it cannot be computed from the status, and it must change together with the
  // picture. It costs one more render, at sign-in and when the server ends the session.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => followStatus(), [status]);

  // No navigation here: the root layout opens Today when completeOnboarding saves the flag.
  const finish = () => {
    if (reducedMotion) return completeOnboarding();
    moving.current = true;
    at.value = withTiming(FRAME.today, { duration: CLOSING_MS, easing: SOFT }, (finished) => {
      if (finished) scheduleOnRN(completeOnboarding);
    });
  };

  // Without the introduction. It never waits for data: Today shows what is still loading.
  const flyToToday = () => {
    if (flying.current) return;
    flying.current = true;
    if (!reducedMotion) {
      at.value = withTiming(FRAME.home, { duration: FLIGHT_MS, easing: SOFT });
      const fadeIn = withTiming(1, { duration: COPY_MS }, (finished) => {
        if (finished) scheduleOnRN(completeFlight);
      });
      // Together with the last bit of the flight, where almost nothing moves anymore.
      todayCopy.value = withDelay(FLIGHT_MS - COPY_MS / 2, fadeIn);
      return;
    }
    const fade = { duration: VEIL_MS, reduceMotion: ReduceMotion.Never };
    veil.value = withTiming(0, fade, (finished) => {
      if (!finished) return;
      todayCopy.value = 1;
      veil.value = withTiming(1, fade, (shown) => {
        if (shown) scheduleOnRN(completeFlight);
      });
    });
  };

  const next = () => {
    if (moving.current) return;
    if (step === LAST_STEP) finish();
    else goTo(step + 1, STEP_MS);
  };
  // Never ignored, because the card has left its place. It is already moving, so this starts fast.
  // It runs on the UI thread, so the card also flies when React is busy.
  const nextAfterSwipe = () => {
    'worklet';
    scheduleOnRN(startStep, LAST_STEP);
    playTo(FRAME.win, STEP_MS, EASE_OUT);
  };

  return {
    step,
    at,
    veil,
    todayCopy,
    flyToToday,
    entering: status === 'flying',
    next,
    nextAfterSwipe,
    skip: completeOnboarding,
  };
}
