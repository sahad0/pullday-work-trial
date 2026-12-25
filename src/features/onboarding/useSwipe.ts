import { useEffect } from 'react';
import { usePanGesture } from 'react-native-gesture-handler';
import {
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useLoop } from '@/components/useLoop';
import { along, COMMIT_DISTANCE, gradeOnRelease } from '@/features/daily/swipeRules';

import { FRAME } from './frames';

const LOOP_MS = 5000;
const START_DELAY_MS = 1200; // First the card gets to its place.
const REACH = { x: 84, y: 14 }; // How far the hand moves the card.
const DEGREES_PER_DP = 1 / 6;
const MAX_ANGLE = 20;
const THROW = { x: 460, y: 760 }; // From the middle to outside the page.

// One round of the hand: right, left, up, and right again. It starts at the right, and with reduced
// motion it stays there.
const TIMES = [0, 0.18, 0.34, 0.52, 0.66, 0.84, 1];
const HAND_X = [1, 1, -1, -1, 0, 0, 1];
const HAND_Y = [0, 0, 0, 0, -1, -1, 0];

function soften(part: number) {
  'worklet';
  return Math.sin((part * Math.PI) / 2);
}

type Options = {
  at: SharedValue<number>;
  active: boolean; // the swipe step is on the screen
  pageScale: number; // the finger moves in screen dp, the card in page units
  onSwiped: () => void; // A worklet, so the throw does not wait for React.
};

// The big card of step 2. A hand shows the three ways, until a finger takes the card.
export function useSwipe({ at, active, pageScale, onSwiped }: Options) {
  const loop = useLoop(active, LOOP_MS, START_DELAY_MS, true);
  const held = useSharedValue(0); // 1 while a finger has the card, and the hand is gone
  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const throwX = useSharedValue(1); // The arrow button throws it to the right.
  const throwY = useSharedValue(0);

  // Shown again after a session that ended: the last swipe is forgotten.
  useEffect(() => {
    if (!active) return;
    dragX.value = 0;
    dragY.value = 0;
    held.value = 0;
    throwX.value = 1;
    throwY.value = 0;
  }, [active, dragX, dragY, held, throwX, throwY]);

  const handX = useDerivedValue(
    () => soften(interpolate(loop.value, TIMES, HAND_X)) * (1 - held.value),
  );
  const handY = useDerivedValue(
    () => soften(interpolate(loop.value, TIMES, HAND_Y)) * (1 - held.value),
  );

  const letGo = () => {
    'worklet';
    dragX.value = withSpring(0, { duration: 400, dampingRatio: 0.8 });
    dragY.value = withSpring(0, { duration: 400, dampingRatio: 0.8 });
    held.value = withTiming(0, { duration: 400 });
  };

  // From the throw until React changes the step, a finger must not move the card anymore.
  const isThrown = () => {
    'worklet';
    return at.value > FRAME.swipe;
  };

  const gesture = usePanGesture({
    enabled: active,
    onActivate: () => {
      if (isThrown()) return;
      held.value = withTiming(1, { duration: 120 });
    },
    onUpdate: (event) => {
      if (isThrown()) return;
      dragX.value = event.translationX / pageScale;
      dragY.value = event.translationY / pageScale;
    },
    onDeactivate: ({ canceled, velocityX, velocityY }) => {
      if (isThrown()) return;
      const way = canceled ? null : gradeOnRelease(dragX.value, dragY.value, velocityX, velocityY);
      if (!way) return letGo();
      throwX.value = along(way, 1, 0);
      throwY.value = -along(way, 0, -1);
      onSwiped();
    },
  });

  const cardStyle = useAnimatedStyle(() => {
    const arrived = interpolate(at.value, [FRAME.eight, FRAME.swipe], [0, 1], 'clamp');
    const thrown = interpolate(at.value, [FRAME.swipe, FRAME.win], [0, 1], 'clamp');
    const x = arrived * (dragX.value + REACH.x * handX.value) + thrown * throwX.value * THROW.x;
    const y = arrived * (dragY.value + REACH.y * handY.value) + thrown * throwY.value * THROW.y;
    const angle = Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, x * DEGREES_PER_DP));
    return {
      opacity: interpolate(thrown, [0.7, 1], [1, 0], 'clamp'),
      transform: [{ translateX: x }, { translateY: y }, { rotate: `${angle}deg` }],
    };
  });

  const handStyle = useAnimatedStyle(() => ({
    opacity:
      interpolate(
        at.value,
        [FRAME.swipe - 0.4, FRAME.swipe, FRAME.swipe + 0.3],
        [0, 1, 0],
        'clamp',
      ) *
      (1 - held.value),
  }));

  // Where the card goes, for the list of words. A full reach of the hand counts as a full swipe.
  const x = useDerivedValue(() => dragX.value + COMMIT_DISTANCE * handX.value);
  const y = useDerivedValue(() => dragY.value + COMMIT_DISTANCE * handY.value);

  return { gesture, cardStyle, handStyle, x, y };
}
