import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import type { Rarity } from '@/api/contract';
import type { ServerCard } from '@/api/types';
import { RARITIES } from '@/theme';
import { storage } from '@/utils/storage';

import { countAnswers, saveAnswer } from './progress';

const RESULT_MS = 600;
const HAS_SORTED_KEY = 'hasSortedACard';

export type Result = { correct: boolean; text: string };

// Which card is next, and what happens when one is graded.
export function useChallenge(userId: string, day: string, cards: ServerCard[]) {
  const [answered, setAnswered] = useState(() => countAnswers(userId, day));
  const [result, setResult] = useState<Result | null>(null);
  const [isFirstTime, setIsFirstTime] = useState(() => storage.getString(HAS_SORTED_KEY) === undefined);

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), RESULT_MS);
    return () => clearTimeout(timer);
  }, [result]);

  const recordGrade = (index: number, guess: Rarity) => {
    const { id, rarity } = cards[index];
    const saved = saveAnswer(userId, day, index, { cardId: id, guess });
    setAnswered(countAnswers(userId, day));
    if (!saved) return;

    const correct = guess === rarity;
    const text = correct ? `Correct · ${RARITIES[rarity].label}` : `It was ${RARITIES[rarity].label}`;
    setResult({ correct, text });
    setIsFirstTime(false);
    storage.setString(HAS_SORTED_KEY, 'yes');
    Haptics.notificationAsync(
      correct ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning,
    );
    AccessibilityInfo.announceForAccessibility(text);
  };

  return { answered, result, isFirstTime, recordGrade };
}
