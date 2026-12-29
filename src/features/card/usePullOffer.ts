import { useMe } from '@/features/auth/useMe';
import { nextPullWords } from '@/features/daily/nextPull';
import { usePendingCount } from '@/features/daily/pending';
import { useDaily } from '@/features/daily/useDaily';
import { useNextPull } from '@/features/daily/useNextPull';
import { useSavedCount } from '@/features/daily/useSavedCount';
import { useUnrevealed } from '@/features/reveal/unrevealed';
import { useToday } from '@/utils/today';

// How a user can win a card they do not have, right now. `start`: the words on the button of today's pull.
// `wait`: that pull is done, and this is when the next one comes. Undefined: Today has something else to finish
// first, or the cards of today are not on the phone.
export function usePullOffer(): { start: string } | { wait: string } | undefined {
  const userId = useMe().data?.userId ?? '';
  const today = useToday();
  const daily = useDaily().data;
  const day = daily?.day ?? today;
  const saved = useSavedCount(userId, day);
  const isUnsent = usePendingCount(userId) > 0;
  const isUnrevealed = useUnrevealed(userId) !== undefined;
  const hours = useNextPull(day);

  if (daily?.completed) return { wait: nextPullWords(hours).spoken.toLowerCase() };
  if (!daily || isUnsent || isUnrevealed) return undefined;
  return { start: saved > 0 ? 'Resume pull' : 'Start daily pull' };
}
