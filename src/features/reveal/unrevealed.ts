import { useMMKVObject } from 'react-native-mmkv';

import type { ServerCard } from '@/api/types';
import { storage, userKey } from '@/utils/storage';

import type { Beat } from './useBeat';

// The last won card that the user has not seen yet, with all its reveal needs. So it can be revealed on
// a later day too, and a killed app shows the same card again. The server already gave the card: this
// file cannot add or lose one. It is removed when the card is seen. One place is enough: the next challenge
// opens only after that (see ChallengeScreen).
type Unrevealed = { day: string; card: ServerCard; streak: number; bestStreak: number; beat: Beat };

const keyFor = (userId: string) => userKey(userId, 'unrevealed');

export const loadUnrevealed = (userId: string) => storage.getJson<Unrevealed>(keyFor(userId));

export const saveUnrevealed = (userId: string, item: Unrevealed) =>
  storage.setJson(keyFor(userId), item);

export const clearUnrevealed = (userId: string) => storage.remove(keyFor(userId));

// Follows the saved file.
export function useUnrevealed(userId: string): Unrevealed | undefined {
  const [item] = useMMKVObject<Unrevealed>(keyFor(userId));
  return item;
}
