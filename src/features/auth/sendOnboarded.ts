import { api } from '@/api/client';

import { getUser, isOnboarded } from './session';
import { setMe } from './useMe';

// Tells the server that the introduction is done, if only the phone knows it. Safe to call at any time.
export async function sendOnboarded() {
  const user = getUser();
  if (!user || user.onboarded !== false || !isOnboarded(user)) return;
  await api.post('/me/onboarded');
  // Someone else can be signed in by now. And only this one value, because the rest of a slow answer is old.
  const me = getUser();
  if (me?.userId === user.userId) setMe({ ...me, onboarded: true });
}
