import type { ServerDaily } from '@/api/types';
import { getUser } from '@/features/auth/session';
import { storage, userKey } from '@/utils/storage';

// The last answer of /daily, saved so the challenge works offline. It has the cards of one day. The next
// day needs internet.
const keyFor = (userId: string) => userKey(userId, 'daily');

function readSaved(): ServerDaily | undefined {
  const user = getUser();
  return user && storage.getJson<ServerDaily>(keyFor(user.userId));
}

export function saveDaily(daily: ServerDaily) {
  const user = getUser();
  if (user) storage.setJson(keyFor(user.userId), daily);
}

export const removeDaily = (userId: string) => storage.remove(keyFor(userId));

export function loadDaily(day: string): ServerDaily | undefined {
  const saved = readSaved();
  // The server's day can be ahead of the phone's after a flight west: its day never goes back.
  return saved && saved.day >= day ? saved : undefined;
}

export function findSavedReward(cardId: string) {
  const reward = readSaved()?.reward;
  return reward?.id === cardId ? reward : undefined;
}
