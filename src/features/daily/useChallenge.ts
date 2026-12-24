import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import type { Rarity } from '@/api/contract';
import type { ServerCard } from '@/api/types';
import { RARITIES } from '@/theme';
import { formatCardName } from '@/utils/format';
import { storage, userKey } from '@/utils/storage';

import { countAnswers, saveAnswer } from './progress';

export const RESULT_MS = 900; // Long enough to read. The next card does not wait for it.

// Has this user ever sorted a card? For each user, because two can share a phone.
const hasSortedKey = (userId: string) => userKey(userId, 'hasSortedACard');

export type Result = { correct: boolean; text: string; card: ServerCard; guess: Rarity };

// Which card is next, and what happens when one is graded.
export function useChallenge(userId: string, day: string, cards: ServerCard[]) {
  const [answered, setAnswered] = useState(() => countAnswers(userId, day));
  const [result, setResult] = useState<Result | null>(null);
  const [isFirstTime, setIsFirstTime] = useState(() => storage.getString(hasSortedKey(userId)) === undefined);

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), RESULT_MS);
    return () => clearTimeout(timer);
  }, [result]);

  const recordGrade = (index: number, guess: Rarity) => {
    const { id, rarity } = cards[index];
    const saved = saveAnswer(userId, day, index, { cardId: id, guess }, cards.length);
    setAnswered(countAnswers(userId, day));
    if (!saved) return;

    const correct = guess === rarity;
    const text = correct ? `Correct · ${RARITIES[rarity].label}` : `It was ${RARITIES[rarity].label}`;
    setResult({ correct, text, card: cards[index], guess });
    setIsFirstTime(false);
    storage.setString(hasSortedKey(userId), 'yes');
    Haptics.notificationAsync(
      correct ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning,
    );
    const next = cards[index + 1];
    AccessibilityInfo.announceForAccessibility(next ? `${text}. Next card: ${formatCardName(next.cardName)}` : text);
  };

  return { answered, result, isFirstTime, recordGrade };
}
