import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import type { Rarity } from '@/api/contract';
import type { ServerCard } from '@/api/types';
import { RARITIES } from '@/theme';
import { formatCardName } from '@/utils/format';
import { storage } from '@/utils/storage';

import { countAnswers, removeAnswer, saveAnswer } from './progress';
import { useUndoWindow } from './useUndoWindow';

const RESULT_MS = 900; // Long enough to read. The next card does not wait for it.

// Was a card ever sorted on this phone? Not made with userKey, because signing out and the resets remove those
// files, and then the hint would play again.
const HAS_SORTED_KEY = 'hasSortedACard';
// Were the seconds on the undo key ever shown on this phone? Its own key, so who played before undo sees them too.
const HAS_SEEN_UNDO_KEY = 'hasSeenUndoTime';

export type Result = { correct: boolean; text: string; card: ServerCard; guess: Rarity };

// Which card is next, and what happens when one is graded.
export function useChallenge(userId: string, day: string, cards: ServerCard[]) {
  const [answered, setAnswered] = useState(() => countAnswers(userId, day));
  const [result, setResult] = useState<Result | null>(null);
  const { openUndo, closeUndo, ...undoWindow } = useUndoWindow(cards.length);
  const [isFirstTime, setIsFirstTime] = useState(
    () => storage.getString(HAS_SORTED_KEY) === undefined,
  );
  const [isUndoNew, setIsUndoNew] = useState(
    () => storage.getString(HAS_SEEN_UNDO_KEY) === undefined,
  );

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
    const text = correct
      ? `Correct · ${RARITIES[rarity].label}`
      : `It was ${RARITIES[rarity].label}`;
    setResult({ correct, text, card: cards[index], guess });
    openUndo(index, isUndoNew);
    setIsFirstTime(false);
    storage.setString(HAS_SORTED_KEY, 'yes');
    Haptics.notificationAsync(
      correct ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning,
    );
    const next = cards[index + 1];
    // The last card cannot be undone, so it does not count as seen.
    if (next) {
      setIsUndoNew(false);
      storage.setString(HAS_SEEN_UNDO_KEY, 'yes');
    }
    AccessibilityInfo.announceForAccessibility(
      next ? `${text}. Next card: ${formatCardName(next.cardName)}` : text,
    );
  };

  const recordUndo = (index: number) => {
    closeUndo();
    if (!removeAnswer(userId, day, cards.length)) return;

    const left = countAnswers(userId, day);
    setAnswered(left);
    setResult(null); // The word is the question again.
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    AccessibilityInfo.announceForAccessibility(
      `${formatCardName(cards[index].cardName)} is back. ${left} of ${cards.length} sorted.`,
    );
  };

  return { answered, result, isFirstTime, undoWindow, recordGrade, recordUndo };
}
