import { useEffect, useEffectEvent, useState } from 'react';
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
import { useSafeAreaFrame } from 'react-native-safe-area-context';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import type { Rarity } from '@/api/contract';

import { PILE_SIZE } from './layout';
import { along, gradeOnRelease, isOnCard } from './swipeRules';
import { useCardPlace } from './useCardPlace';

const MAX_FLY_MS = 350;
const FRAME_MS = 16;
const FADE_MS = 150; // Instead of flying, with reduced motion on.
const NUDGE = 45;
const NUDGE_DELAY_MS = 700;
const NUDGE_STEP_MS = 350;
const DOWN_RESISTANCE = 0.35;
const DEGREES_PER_DP = 0.13;
const MAX_ANGLE = 24;

type Options = {
  cardIndex: number;
  total: number;
  nudge: boolean; // show a new user the three ways, once
  canUndo: boolean; // the most recent swipe can be taken back
  // Two worklets that save on the UI thread. They answer false when nothing was saved.
  saveGrade: (cardIndex: number, guess: Rarity) => boolean;
  saveUndo: (cardIndex: number) => boolean;
  // After the saving, for React. They can come late, when JS is busy.
  onGraded: (cardIndex: number, guess: Rarity, saved: boolean) => void;
  onUndone: (cardIndex: number) => void; // the card that is on top again
};

// Everything that moves the top card. It runs on the UI thread, so it stays smooth while React works.
export function useSwipeCard({
  cardIndex,
  total,
  nudge,
  canUndo,
  saveGrade,
  saveUndo,
  onGraded,
  onUndone,
}: Options) {
  const { width, height } = useSafeAreaFrame();
  const place = useCardPlace();
  const reducedMotion = useReducedMotion();

  // The card on top. It can be ahead of `cardIndex`, because it does not wait for React.
  const index = useSharedValue(cardIndex);
  const lastInPile = Math.min(cardIndex + PILE_SIZE, total) - 1;
  const lastReady = useSharedValue(lastInPile); // the last card that React has drawn
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const touchX = useSharedValue(0);
  const touchY = useSharedValue(0);
  const shown = useSharedValue(1); // Only below 1 while a card fades out or in with reduced motion.
  const flying = useSharedValue(false); // from the throw until the next card is on top
  const thrown = useSharedValue<Rarity | null>(null); // the grade of a throw that is not final yet
  const holding = useSharedValue(false); // the finger has the top card
  const landed = useSharedValue({ x: 0, y: 0 }); // where the last card left, until its answer is there
  const leftAt = useSharedValue({ x: 0, y: 0 }); // the same place, kept for an undo
  const undone = useSharedValue(false); // the top card came back by an undo, and was not moved since
  const handShown = useSharedValue(0); // 1 while the hand shows a new user the three ways

  // The card behind is in the middle by now, so it only has to become the one the finger moves.
  const showCard = (nextIndex: number) => {
    'worklet';
    index.value = nextIndex;
    flying.value = false;
    x.value = 0;
    y.value = 0;
    shown.value = 1;
  };

  // The only place where a throw becomes final: the card has left the screen, or the finger went on without it.
  // It takes `thrown` away, so the second of the two finds nothing to grade.
  const finishThrow = () => {
    'worklet';
    if (thrown.value) {
      // Saved first and right here: when the app is killed while JS is busy, onGraded never runs.
      const saved = saveGrade(index.value, thrown.value);
      scheduleOnRN(onGraded, index.value, thrown.value, saved);
    }
    thrown.value = null;
    leftAt.value = { x: x.value, y: y.value };
    // At once, also when React is busy. Without a next card this one stays outside, and counts as flying.
    if (index.value < lastReady.value) {
      landed.value = leftAt.value;
      showCard(index.value + 1);
    }
  };

  // A touch on the flying card cancels the animation. Then `finished` is false, and nothing is graded.
  const throwCard = (guess: Rarity, velocityX: number, velocityY: number) => {
    'worklet';
    const land = (finished?: boolean) => {
      'worklet';
      if (finished) finishThrow();
    };
    const exit = guess === 'holo' ? height * 0.8 : width;
    flying.value = true;
    thrown.value = guess;
    landed.value = { x: 0, y: 0 };
    undone.value = false;
    handShown.value = withTiming(0, { duration: FADE_MS });

    if (reducedMotion) {
      shown.value = withTiming(
        0,
        { duration: FADE_MS, reduceMotion: ReduceMotion.Never },
        (finished) => {
          // Outside the screen, like a thrown card. Else a touch could bring it back while it waits for React.
          if (finished) {
            x.value = along(guess, 1, 0) * exit;
            y.value = along(guess, 0, 1) * exit;
          }
          land(finished);
        },
      );
      return;
    }

    // The card keeps the speed of the finger, however fast, so a flick does not brake when the finger lets go.
    // Only a slow one is made faster. At least one frame: else it lands before its other axis has started.
    const left = exit - along(guess, x.value, y.value);
    const speed = Math.max(along(guess, velocityX, velocityY), 1);
    const duration = Math.min(MAX_FLY_MS, Math.max(FRAME_MS, (left / speed) * 1000));
    const drift = duration / 1000;
    const toX = guess === 'holo' ? x.value + velocityX * drift : along(guess, 1, 0) * exit;
    const toY = guess === 'holo' ? -exit : y.value + velocityY * drift;

    // Only the axis that leaves the screen can say that the card has landed. The other one may have nowhere
    // to go, and Reanimated then calls it finished at once.
    shown.value = 1;
    x.value = withTiming(
      toX,
      { duration, easing: Easing.linear },
      guess === 'holo' ? undefined : land,
    );
    y.value = withTiming(
      toY,
      { duration, easing: Easing.linear },
      guess === 'holo' ? land : undefined,
    );
  };

  const returnToMiddle = (velocityX: number, velocityY: number) => {
    'worklet';
    flying.value = false;
    x.value = withSpring(0, { duration: 400, dampingRatio: 0.8, velocity: velocityX });
    y.value = withSpring(0, { duration: 400, dampingRatio: 0.8, velocity: velocityY });
  };

  // React has drawn more cards. Mostly the next one is on top already, and may even be in the hand.
  const showNextCard = (nextIndex: number, last: number) => {
    'worklet';
    lastReady.value = last;
    landed.value = { x: 0, y: 0 };
    if (index.value < nextIndex) showCard(nextIndex);
  };

  // Counted, because after an undo the same card can be graded again before React draws. Then `cardIndex` did not
  // change, but the pile must still hear that the answer is there.
  const [undos, setUndos] = useState(0);
  const tellUndone = (undoneIndex: number) => {
    setUndos((count) => count + 1);
    onUndone(undoneIndex);
  };

  // An Effect Event, because the worklet is a new function in every render. That must not tell the pile again:
  // only a new card may.
  const tellPile = useEffectEvent((nextIndex: number, last: number) =>
    scheduleOnUI(showNextCard, nextIndex, last),
  );
  useEffect(() => {
    tellPile(cardIndex, lastInPile);
  }, [cardIndex, lastInPile, undos]);

  // When the challenge opens. It cannot play again later: `nudge` only ever turns off, and Reanimated reads
  // reduced motion once, when the app starts.
  useEffect(() => {
    if (!nudge || reducedMotion) return;
    const lean = (to: number) =>
      withTiming(to, { duration: NUDGE_STEP_MS, easing: Easing.inOut(Easing.quad) });
    x.value = withDelay(NUDGE_DELAY_MS, withSequence(lean(-NUDGE), lean(NUDGE), lean(0)));
    y.value = withDelay(NUDGE_DELAY_MS + 3 * NUDGE_STEP_MS, withSequence(lean(-NUDGE), lean(0)));
    handShown.value = withSequence(
      withDelay(NUDGE_DELAY_MS / 2, withTiming(1, { duration: NUDGE_STEP_MS })),
      withDelay(5 * NUDGE_STEP_MS, withTiming(0, { duration: NUDGE_STEP_MS })),
    );
  }, [nudge, reducedMotion, x, y, handShown]);

  const angle = useDerivedValue(() =>
    reducedMotion ? 0 : Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, x.value * DEGREES_PER_DP)),
  );

  const gesture = usePanGesture({
    minDistance: 1,
    // A finger on a flying card catches it: it stops, and letting go decides again. A finger next to it goes on
    // to the next card. If React has not drawn that one yet, this touch does nothing.
    onBegin: ({ absoluteX, absoluteY }) => {
      const onCard = isOnCard(
        absoluteX - place.x - x.value,
        absoluteY - place.y - y.value,
        angle.value,
        place,
      );
      const catches = thrown.value !== null && onCard;
      if (flying.value && !catches) finishThrow();
      holding.value = catches || !flying.value;
      if (!holding.value) return;
      thrown.value = null;
      cancelAnimation(x);
      cancelAnimation(y);
      // A finger next to a card that is on its way back, after an undo or after a swipe that was too short, does
      // not wait for it: the card is in the middle at once. Else a swipe would start from the edge of the screen,
      // and count for the wrong side.
      if (!onCard) {
        x.value = 0;
        y.value = 0;
      }
      shown.value = 1;
      handShown.value = withTiming(0, { duration: FADE_MS });
      startX.value = x.value;
      startY.value = y.value > 0 ? y.value / DOWN_RESISTANCE : y.value;
      touchX.value = absoluteX;
      touchY.value = absoluteY;
    },
    // translationX counts from the first movement, not from the touch. Without that first bit the
    // card stays behind the finger. With a second finger down, absoluteX is the middle between the two, and the
    // card would jump there. (maxPointers would not help: it cancels the swipe when the other thumb comes early.)
    onActivate: ({ absoluteX, absoluteY, numberOfPointers }) => {
      if (!holding.value) return;
      landed.value = { x: 0, y: 0 };
      undone.value = false;
      if (numberOfPointers > 1) return;
      startX.value += absoluteX - touchX.value;
      startY.value += absoluteY - touchY.value;
    },
    onUpdate: (event) => {
      if (!holding.value) return;
      x.value = startX.value + event.translationX;
      const nextY = startY.value + event.translationY;
      y.value = nextY > 0 ? nextY * DOWN_RESISTANCE : nextY;
    },
    onDeactivate: ({ canceled, velocityX, velocityY }) => {
      if (canceled || !holding.value) return;
      const guess = gradeOnRelease(x.value, y.value, velocityX, velocityY);
      if (guess) throwCard(guess, velocityX, velocityY);
      else returnToMiddle(velocityX, velocityY);
    },
    // Canceled: a tap without a drag, or the system took the touch away. Neither is a grade.
    onFinalize: ({ canceled }) => {
      if (canceled && holding.value) returnToMiddle(0, 0);
      holding.value = false;
    },
  });

  // For the words and the buttons: they keep showing the way of the last card until its answer is there.
  // Else the question would flash in between. A card that comes back by an undo goes no way: it is a question again.
  const wayX = useDerivedValue(() => (undone.value ? 0 : x.value + landed.value.x));
  const wayY = useDerivedValue(() => (undone.value ? 0 : y.value + landed.value.y));

  // The buttons throw the card the same way a finger does. While a card is still flying a press does nothing:
  // it must not change that grade, and the next card is not on top yet.
  // A press is for the card React was showing. If a swipe has moved the pile on since, the press is dropped:
  // it would grade a card the user never pressed for.
  const pressGrade = (guess: Rarity, pressedIndex: number) => {
    'worklet';
    if (flying.value || index.value !== pressedIndex) return;
    holding.value = false; // a finger that rests on the card must not pull it back
    throwCard(guess, 0, 0);
  };
  const grade = (guess: Rarity) => scheduleOnUI(pressGrade, guess, cardIndex);

  // The throw backwards: the most recent card comes back from where it left. It is dropped for the same reasons as
  // `pressGrade`, so a fast second press never takes back a second card. Also while a finger holds the top card.
  const pressUndo = (pressedIndex: number) => {
    'worklet';
    if (flying.value || holding.value || index.value !== pressedIndex) return;
    if (!saveUndo(pressedIndex - 1)) return;
    landed.value = { x: 0, y: 0 };
    undone.value = true;
    showCard(pressedIndex - 1);
    scheduleOnRN(tellUndone, index.value);
    if (reducedMotion) {
      shown.value = 0;
      shown.value = withTiming(1, { duration: FADE_MS, reduceMotion: ReduceMotion.Never });
      return;
    }
    x.value = leftAt.value.x;
    y.value = leftAt.value.y;
    returnToMiddle(0, 0);
  };
  const undo = () => {
    if (canUndo) scheduleOnUI(pressUndo, cardIndex);
  };

  return {
    gesture,
    grade,
    canUndo,
    undo,
    index,
    x,
    y,
    wayX,
    wayY,
    angle,
    shown,
    handShown,
  };
}

export type SwipeCardState = ReturnType<typeof useSwipeCard>;
