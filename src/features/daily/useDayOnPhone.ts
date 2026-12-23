import { useIsFocused } from 'expo-router';

import { hasSeenReveal } from '@/features/reveal/useBeat';

import { countAnswers } from './progress';

// What this phone knows about the day: how many cards are sorted, and if the new card was revealed.
// Read again each time the screen comes back into view.
export function useDayOnPhone(userId: string, day: string) {
  useIsFocused();
  return { saved: countAnswers(userId, day), revealSeen: hasSeenReveal(userId, day) };
}
