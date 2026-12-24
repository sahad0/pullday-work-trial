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
  roll: { at: 1130, duration: 1500 }, // spring. The number lands about 250 later.
  crossFade: { at: 900, duration: 200 }, // instead of the roll, with reduced motion
  // These start in the moment the number lands.
  punch: { at: 0, duration: 90 },
  punchSettle: { at: 0, duration: 700 }, // spring
  today: { at: 200, duration: 800 }, // spring
  // From the start again. Until here the user can read the number.
  end: 2450,
};

export const READY = {
  streakGone: { at: 0, duration: 400 },
  card: { at: 300, duration: 400 },
  words: { at: 600, duration: 300 },
};

// Beat 3, one set for each rarity. Here `at` counts from the tap that turns the card.
export const WAITING_GONE = { at: 0, duration: 150 }; // "it's here" and the card behind

export const COMMON = {
  turn: { at: 0, duration: 480 },
  hit: 240, // the front is seen
  settle: { at: 400, duration: 300 },
  words: { at: 300, duration: 250 },
  total: 700,
};

export const RARE = {
  lift: { at: 0, duration: 400 },
  // It waits in the air until the turn.
  turn: { at: 620, duration: 480 },
  drop: { at: 1010, duration: 190 },
  // The landing. Everything answers in the same moment.
  hit: 1200,
  dent: { at: 1200, duration: 160 },
  words: { at: 1180, duration: 60 },
  hop: { at: 1200, duration: 400 },
  total: 1600,
};

export const HOLO = {
  star: { at: 0, duration: 800 },
  closer: { at: 0, duration: 700 },
  page: { at: 620, duration: 180 }, // the plain violet that replaces the star
  // Nothing moves until the turn.
  turn: { at: 1100, duration: 1100 },
  hit: 1650, // the front is seen
  words: { at: 2050, duration: 300 },
  total: 2400,
};

// Instead of all that, with reduced motion: only fades.
export const STILL = {
  common: { fade: { at: 0, duration: 300 }, words: { at: 150, duration: 150 } },
  rare: { fade: { at: 0, duration: 300 }, words: { at: 300, duration: 100 } },
  holoPage: { at: 0, duration: 300 },
  holo: { fade: { at: 300, duration: 300 }, words: { at: 600, duration: 100 } },
};

// The light on the button of a special card, once. From the moment the button starts to appear.
export const BUTTON_SHINE = { at: 250, duration: 900 };

// A tap this soon in the moment is the second half of a double tap on the button, and not a skip.
export const NO_SKIP_BEFORE = 400;
export const SKIP = { at: 0, duration: 250 }; // what is left of the moment, after a tap
// The shadow of the card is gone while the card moves, and is back when the moment ends.
export const SHADOW_BACK = 200;
export const LEAVE = { at: 0, duration: 420 };

export const LOOP = { breath: 1500 };

export const LINEAR = Easing.bezier(0, 0, 1, 1);
export const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);
// Starts gently, so nothing appears suddenly.
const EASE_SOFT = Easing.bezier(0.3, 0.3, 0.3, 1);

export type Step = { at: number; duration: number };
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
