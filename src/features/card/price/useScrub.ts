import {
  usePanGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import {
  ReduceMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { EASE_OUT } from '@/theme';
import { playHaptics } from '@/utils/playHaptics';

import { DRAG_START } from '../dragStart';
import { nearestWeek, type ChartLayout } from './chartLayout';

const READ_MS = 1000; // After the finger is lifted the week stays this long, so it can be read.
const STEP = { duration: 120, easing: EASE_OUT }; // from one week to the next
const GROW = { duration: 140, easing: EASE_OUT }; // from "now" to the gold card, and back
const HOME = { duration: 320, easing: EASE_OUT }; // back to the last week
const LONGEST_TAP_MS = 10_000; // A finger that rests on a week and is lifted counts as a tap too.

export type Scrub = {
  place: SharedValue<number>; // of the pole, in weeks. Between two weeks while it moves
  open: SharedValue<number>; // 0: the small "now". 1: the gold card with the week
  waiting: SharedValue<number>; // 1 between lifting the finger and going back to "now"
};

const tick = () => playHaptics(['light']);

// The finger on the chart. Everything runs on the UI thread, without a render of React. Only the haptic tick of a
// new week goes to the other thread.
export function useScrub(chart: ChartLayout) {
  const { last } = chart;
  const place = useSharedValue(last);
  const open = useSharedValue(0);
  const waiting = useSharedValue(0);
  const week = useSharedValue(last); // where `place` is going

  const show = (next: number) => {
    'worklet';
    waiting.value = 0;
    open.value = withTiming(1, GROW);
    place.value = withTiming(next, STEP); // This also stops the way back to "now".
    if (next === week.value) return;
    week.value = next;
    scheduleOnRN(tick);
  };

  const letGo = () => {
    'worklet';
    waiting.value = 1;
    const goHome = withTiming(last, HOME, (finished) => {
      if (!finished) return; // The finger is back.
      waiting.value = 0;
      week.value = last;
      open.value = withTiming(0, GROW);
    });
    // Reduced motion takes away the slide, but not the time to read.
    place.value = withDelay(READ_MS, goHome, ReduceMotion.Never);
  };

  const pan = usePanGesture({
    activeOffsetX: DRAG_START,
    failOffsetY: DRAG_START,
    onActivate: (event) => show(nearestWeek(event.x, chart)),
    onUpdate: (event) => {
      const next = nearestWeek(event.x, chart);
      if (next !== week.value) show(next); // The same week again would start its slide again, and it would not move.
    },
    onDeactivate: letGo,
  });
  const tap = useTapGesture({
    maxDuration: LONGEST_TAP_MS,
    maxDistance: DRAG_START[1], // A longer way is a drag: sideways the pan, up or down the page.
    onActivate: (event) => {
      show(nearestWeek(event.x, chart));
      letGo();
    },
  });

  // For a screen reader: one week further, and the place it is then in.
  const move = (steps: number) => {
    const next = Math.max(0, Math.min(last, week.value + steps));
    week.value = next;
    place.value = next;
    open.value = next === last ? 0 : 1;
    return next;
  };

  return { gesture: useSimultaneousGestures(pan, tap), move, place, open, waiting };
}
