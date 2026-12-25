import { useEffect, useEffectEvent } from 'react';
import { AccessibilityInfo } from 'react-native';
import {
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';

import type { ServerCard } from '@/api/types';
import { RARITY_EFFECTS } from '@/components/rarityEffects';
import { formatCardName, formatGrade } from '@/utils/format';
import { playHaptics } from '@/utils/playHaptics';

import { MOMENTS } from './moments';
import { progress, REST } from './moments/moment';
import {
  LINEAR,
  NO_SKIP_BEFORE,
  SHADOW_BACK,
  SKIP,
  tween,
  useCrossing,
  WAITING_GONE,
  whenDone,
} from './timing';
import type { Beat } from './useBeat';

const PERSPECTIVE = 1100;

type Options = { beat: Beat; card: ServerCard; onEnd: () => void };

// Beat 3: the card turns over, in the way of its rarity. One clock runs from 0 to the end of the moment, and
// everything on the screen follows it. So a skip only makes the clock run faster.
// Reduced motion: the back fades out, then the front fades in, and nothing moves.
export function useMoment({ beat, card, onEnd }: Options) {
  const still = useReducedMotion();
  const { play, still: calm, total, hit, restScale } = MOMENTS[card.rarity];
  const { fade, words } = calm;
  const end = still ? words.at + words.duration : total;
  const time = useSharedValue(beat === 'revealed' ? end : 0);

  const followBeat = useEffectEvent(() => {
    if (beat === 'revealing')
      time.value = tween({ at: 0, duration: end }, end, LINEAR, whenDone(onEnd));
    // After a skip. Without a skip it is there already.
    if (beat === 'revealed' && time.value < end) time.value = tween(SKIP, end, LINEAR);
  });
  useEffect(() => followBeat(), [beat]);

  const skip = () => {
    if (time.value >= NO_SKIP_BEFORE) onEnd();
  };

  useCrossing(time, still ? fade.at + fade.duration / 2 : hit, () => {
    playHaptics(RARITY_EFFECTS[card.rarity].haptics);
    AccessibilityInfo.announceForAccessibility(
      `It's yours. ${formatCardName(card.cardName)}, ${card.rarity}, ${formatGrade(card.grader, card.grade)}`,
    );
  });

  const frame = useDerivedValue(() => {
    if (!still) return play(time.value);
    const faded = progress(time.value, fade);
    return {
      ...REST,
      // Changes while nothing is seen. Before that, the size would tell the rarity.
      scale: faded < 0.5 ? 1 : restScale,
      turn: faded < 0.5 ? 0 : 1,
      opacity: Math.abs(2 * faded - 1),
      words: progress(time.value, words),
    };
  });

  const cardStyle = useAnimatedStyle(() => {
    const { y, scale, dent, turn, opacity } = frame.value;
    return {
      opacity,
      transform: [
        { translateY: y + 10 * dent },
        { scaleX: scale * (1 + 0.05 * dent) },
        { scaleY: scale * (1 - 0.05 * dent) },
        { perspective: PERSPECTIVE },
        // The front starts 90 degrees before level, so it is never mirrored.
        { rotateY: `${180 * turn - (turn < 0.5 ? 0 : 180)}deg` },
      ],
    };
  });
  const backStyle = useAnimatedStyle(() => ({ opacity: frame.value.turn < 0.5 ? 1 : 0 }));
  const frontStyle = useAnimatedStyle(() => ({ opacity: frame.value.turn < 0.5 ? 0 : 1 }));

  // A soft shadow is slow to draw again in every frame, so this one never moves: it is seen only at rest.
  const shadowStyle = useAnimatedStyle(() => {
    const gone = progress(time.value, WAITING_GONE);
    const back = progress(time.value, { at: end - SHADOW_BACK, duration: SHADOW_BACK });
    return {
      opacity: Math.max(1 - gone, back),
      transform: [{ scale: frame.value.turn < 0.5 ? 1 : restScale }],
    };
  });

  // "it's here" and the card behind go away at once.
  const waitingStyle = useAnimatedStyle(() => ({
    opacity: 1 - progress(time.value, WAITING_GONE),
  }));
  const nameStyle = useAnimatedStyle(() => ({ opacity: frame.value.words }));
  const yoursStyle = useAnimatedStyle(() => {
    const { words: seen, hop } = frame.value;
    return {
      opacity: seen,
      transform: [{ translateY: interpolate(hop, [0, 1], [0, -30]) }, { rotate: `${-4 * hop}deg` }],
    };
  });

  return {
    time,
    skip,
    shadowStyle,
    cardStyle,
    backStyle,
    frontStyle,
    waitingStyle,
    yoursStyle,
    nameStyle,
  };
}
