import { useEffect } from 'react';
import {
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { Rarity } from '@/api/contract';
import { RARITY_EFFECTS } from '@/components/rarityEffects';

import { EASE_LIGHT, EASE_SPIN, LINEAR, REVEAL, spring, tween, whenDone } from './timing';
import type { Beat } from './useBeat';

const PERSPECTIVE = 900;
const SPIN = 540; // One full turn that shows only the back, then the half turn to the front.
const FACE_UP = 450 / SPIN; // The card is edge on for the last time, and the front takes over.
const SHAKES = 3;

type Options = {
  beat: Beat;
  rarity: Rarity;
  drop: number; // how much lower the face-down card waits
  onFaceUp: () => void;
  onEnd: () => void;
};

// Beat 3: the turn. Every value goes from 0 to 1 once.
export function useRevealAnimation({ beat, rarity, drop, onFaceUp, onEnd }: Options) {
  const still = useReducedMotion();
  const effect = RARITY_EFFECTS[rarity];
  const waves = effect.sparkles.length;
  const start = beat === 'revealed' ? 1 : 0;
  const windUp = useSharedValue(start);
  const turn = useSharedValue(start);
  const settle = useSharedValue(start);
  const sparkles = useSharedValue(beat === 'revealed' ? waves : 0); // 1 after the first wave, 2 after the second
  const sheen = useSharedValue(0); // 1 after the first pass over the card, 2 after the second
  const lit = useSharedValue(start);
  const words = useSharedValue(start);
  const stamp = useSharedValue(start);
  const outline = useSharedValue(start);
  const showOff = useSharedValue(start);

  useEffect(() => {
    if (beat === 'revealing') {
      windUp.value = tween(REVEAL.windUp);
      turn.value = tween(REVEAL.turn, 1, EASE_SPIN);
    }
    // Setting a value stops its animation. After a skip this jumps to the end. Without a skip, all is
    // there already. The light and its words are left out: they start at the turn below, and never jump.
    if (beat === 'revealed') {
      [windUp, turn, settle, outline, showOff].forEach((value) => {
        value.value = 1;
      });
      sparkles.value = waves;
    }
  }, [beat]);

  // Started here and not by a clock, so the sparkles, the words and the haptic never miss the front.
  useAnimatedReaction(
    () => turn.value >= FACE_UP,
    (faceUp, before) => {
      if (!faceUp || before !== false) return;
      settle.value = spring(REVEAL.settle, effect.settleDamping);
      sparkles.value = tween({ at: 0, duration: waves * REVEAL.sparkleWave }, waves, LINEAR, whenDone(onEnd));
      if (!still) {
        const passes = effect.sheen.map((duration, index) =>
          tween({ at: REVEAL.sheenGap, duration }, index + 1, LINEAR),
        );
        sheen.value = withSequence(...passes);
        if (effect.showsOff) showOff.value = tween(REVEAL.showOff, 1, LINEAR);
      }
      lit.value = tween(REVEAL.lit, 1, EASE_LIGHT);
      words.value = tween(REVEAL.words);
      stamp.value = spring(REVEAL.stamp, 0.5);
      if (effect.outline) outline.value = tween(REVEAL.outline, 1, LINEAR);
      scheduleOnRN(onFaceUp);
    },
  );

  // Reduced motion: the back fades out and the front fades in, and the move between them is not seen.
  const stageStyle = useAnimatedStyle(() => {
    const moved = still ? Number(turn.value >= FACE_UP) : turn.value;
    return {
      opacity: still ? Math.min(1, Math.abs(turn.value - FACE_UP) / (1 - FACE_UP)) : 1,
      transform: [{ translateY: drop * (1 - moved) }],
    };
  });

  // Shrinks and shakes, spins, and lands a little too large before it settles. The front starts 90
  // degrees before level, so it is never mirrored.
  const cardStyle = useAnimatedStyle(() => {
    if (still) return { transform: [] };
    const angle = turn.value * SPIN - (turn.value < FACE_UP ? 0 : SPIN);
    const tightened = 0.14 * windUp.value * (1 - settle.value);
    const shake = 3 * Math.sin(windUp.value * SHAKES * 2 * Math.PI) * (1 - windUp.value);
    return {
      transform: [
        { perspective: PERSPECTIVE },
        { rotateZ: `${shake}deg` },
        { rotateY: `${angle}deg` },
        { scale: 1 - tightened },
      ],
    };
  });

  const backStyle = useAnimatedStyle(() => ({ opacity: turn.value < FACE_UP ? 1 : 0 }));
  const frontStyle = useAnimatedStyle(() => ({ opacity: turn.value < FACE_UP ? 0 : 1 }));

  const backdropStyle = useAnimatedStyle(() => ({ opacity: lit.value }));
  const readyWordsStyle = useAnimatedStyle(() => ({ opacity: 1 - windUp.value }));
  const yoursWordsStyle = useAnimatedStyle(() => ({
    opacity: words.value,
    transform: still ? [] : [{ scale: 0.8 + 0.2 * words.value }],
  }));

  // Lands from above, like a stamp.
  const stampStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, stamp.value * 2),
    transform: still ? [] : [{ scale: 1.8 - 0.8 * stamp.value }],
  }));

  return {
    lit,
    backdropStyle,
    sparkles,
    outline,
    showOff,
    sheen,
    stageStyle,
    cardStyle,
    backStyle,
    frontStyle,
    readyWordsStyle,
    yoursWordsStyle,
    stampStyle,
  };
}
