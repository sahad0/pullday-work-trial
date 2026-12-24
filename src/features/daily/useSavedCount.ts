import { useIsFocused } from 'expo-router';

import { countAnswers } from './progress';

// How many cards of the day are sorted on this phone. Read again each time the screen comes back into view.
export function useSavedCount(userId: string, day: string): number {
  useIsFocused();
  return countAnswers(userId, day);
}
