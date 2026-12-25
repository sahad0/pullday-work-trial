import type { WonCard } from '@/api/types';
import { getUser } from '@/features/auth/session';
import { storage, userKey } from '@/utils/storage';

// The ids of the won cards and the day of each, so the week row and "since" also work offline.
const keyFor = (userId: string) => userKey(userId, 'collection');

export const saveCollection = (userId: string, cards: WonCard[]) =>
  storage.setJson(keyFor(userId), cards);

export function loadCollection(): WonCard[] | undefined {
  const user = getUser();
  return user && storage.getJson<WonCard[]>(keyFor(user.userId));
}
