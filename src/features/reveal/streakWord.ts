import type { Reward } from './useReward';

// The words below the giant number.
export function streakWord({ streak, bestStreak }: Reward): string {
  if (streak > 1) return 'day streak';
  if (bestStreak > 1) return 'a fresh start';
  return 'your first day';
}
