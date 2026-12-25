import { useEffect, useEffectEvent } from 'react';
import { useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';

import { useLoop } from '@/components/useLoop';

import { LOOP, READY, STREAK, tween, useCrossing } from './timing';
import type { Beat } from './useBeat';

const WORDS_SEEN = 0.3;

// Beat 2 and the way to it. The streak fades away where it stands, while the card and
// the words appear where they stand: each one starts before the last one is done, and nothing travels.
// Then the card breathes until the user turns it.
export function useReadyAnimation(beat: Beat, onArrived: () => void) {
  const still = useReducedMotion();
  const start = beat === 'revealed' ? 1 : 0;
  const streakGone = useSharedValue(beat === 'streak' ? 0 : 1);
  const card = useSharedValue(start);
  const words = useSharedValue(start);
  const breath = useLoop(beat === 'ready', LOOP.breath, READY.card.duration);

  const arrive = (delay: number) => {
    const later = ({ at, duration }: { at: number; duration: number }) =>
      tween({ at: delay + at, duration });
    streakGone.value = later(READY.streakGone);
    card.value = later(READY.card);
    words.value = later(READY.words);
  };

  // Only when the reveal opens. After the streak, `beat` becomes 'ready' while this is still playing.
  const play = useEffectEvent(() => {
    if (beat === 'streak') arrive(STREAK.end);
    if (beat === 'ready') arrive(0);
  });
  useEffect(() => play(), []);

  useCrossing(words, WORDS_SEEN, onArrived);

  // Once the streak is fading, there is nothing left to skip.
  const skipStreak = () => {
    if (streakGone.value === 0) arrive(0);
  };

  const streakStyle = useAnimatedStyle(() => ({ opacity: 1 - streakGone.value }));
  const wordsStyle = useAnimatedStyle(() => ({ opacity: words.value }));

  const cardStyle = useAnimatedStyle(() => ({
    opacity: card.value,
    transform: [
      { translateY: -5 * breath.value },
      { scale: (still ? 1 : 0.94 + 0.06 * card.value) + 0.015 * breath.value },
    ],
  }));

  return { skipStreak, streakStyle, wordsStyle, cardStyle };
}
