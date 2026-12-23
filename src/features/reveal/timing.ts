import {
  Easing,
  ReduceMotion,
  useAnimatedReaction,
  withDelay,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

// Every duration of the celebration, in milliseconds, and the few helpers that play them.
// `at` counts from the start of the beat.
// A Reanimated spring is much quicker than its duration: it reaches the end after about 1/7 of it and
// looks still after about half. So the springs below have long durations.

export const STREAK = {
  ignite: { at: 300, duration: 1100 }, // spring. The screen itself fades in until then.
  plusOne: { at: 750, duration: 430 }, // pops in, then flies into the number for the last 250
  roll: { at: 1130, duration: 1500 }, // spring. The number lands about 250 later.
  crossFade: { at: 900, duration: 200 }, // instead of the roll, with reduced motion
  // These start in the moment the number lands.
  punch: { at: 0, duration: 90 },
  punchSettle: { at: 0, duration: 700 }, // spring
  sparks: { at: 0, duration: 450 },
  today: { at: 200, duration: 800 }, // spring
  // From the start again. Until here the user can read the number.
  end: 2450,
};

export const READY = {
  streakGone: { at: 0, duration: 400 },
  dark: { at: 0, duration: 900 }, // the violet turns into the dark stage
  card: { at: 300, duration: 400 },
  words: { at: 600, duration: 300 },
};

export const REVEAL = {
  windUp: { at: 0, duration: 320 },
  turn: { at: 280, duration: 850 },
  // These start in the moment the front is seen.
  settle: { at: 0, duration: 1100 }, // spring
  sparkleWave: 800, // The last one to end, so it ends the beat.
  sheenGap: 120, // before each pass
  lit: { at: 0, duration: 800 }, // the dark stage turns into the cream of the app
  words: { at: 380, duration: 300 }, // dark words, so they wait for the light
  stamp: { at: 550, duration: 700 }, // spring
  outline: { at: 100, duration: 900 },
  showOff: { at: 200, duration: 1300 },
};

export const LEAVE = { at: 0, duration: 420 };

// Not equal, so the parts drift apart and never look like a machine.
export const LOOP = { breath: 1500, twinkle: 900 };

export const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);
export const LINEAR = Easing.bezier(0, 0, 1, 1);
// Starts gently, so nothing appears suddenly.
const EASE_SOFT = Easing.bezier(0.3, 0.3, 0.3, 1);
// Slow at both ends, for the change of colour of the whole screen.
export const EASE_LIGHT = Easing.bezier(0.35, 0.15, 0.65, 0.85);
// Softer in the middle, so the eye can follow a spinning card.
export const EASE_SPIN = Easing.bezier(0.5, 0, 0.3, 1);

type Step = { at: number; duration: number };
type OnEnd = (finished?: boolean) => void;

// Each beat draws its own still version, so Reanimated must not skip the animation by itself.
const reduceMotion = ReduceMotion.Never;

// Both go to 1 when nothing else is asked.
export function tween({ at, duration }: Step, to = 1, easing = EASE_SOFT, onEnd?: OnEnd) {
  'worklet';
  return withDelay(at, withTiming(to, { duration, easing, reduceMotion }, onEnd), reduceMotion);
}

export function spring({ at, duration }: Step, dampingRatio: number, to = 1) {
  'worklet';
  return withDelay(at, withSpring(to, { duration, dampingRatio, reduceMotion }), reduceMotion);
}

// Not called when the animation was cut short, for example because the screen closed.
export function whenDone(callback: () => void): OnEnd {
  'worklet';
  return (finished) => {
    'worklet';
    if (finished) scheduleOnRN(callback);
  };
}

// Calls back once, in the frame where the value passes the line. This keeps a haptic on the beat.
export function useCrossing(value: SharedValue<number>, line: number, callback: () => void) {
  useAnimatedReaction(
    () => value.value >= line,
    (passed, before) => {
      if (passed && before === false) scheduleOnRN(callback);
    },
  );
}
