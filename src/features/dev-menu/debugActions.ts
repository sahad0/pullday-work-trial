// What the developer menu does to the account: move its day, and the two resets. Each asks a debug route of
// the server, then drops what the phone saved and is wrong now, and loads it again.
import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import { queryClient } from '@/api/queryClient';
import { queryKeys } from '@/api/queryKeys';
import type { ServerMe } from '@/api/types';
import { getUser } from '@/features/auth/session';
import { setMe } from '@/features/auth/useMe';
import { refreshBinder } from '@/features/collection/useBinder';
import { removeDaily } from '@/features/daily/savedDaily';
import { sendPending } from '@/features/daily/sendPending';
import { storage } from '@/utils/storage';

type Forget = (userId: string) => void;

async function run(path: string, forget: Forget, body?: object) {
  // First, or a finish that waits would be lost, or be counted after the reset. Opened by a link, the menu
  // can be the first screen, and then nothing else has sent it yet.
  await sendPending().catch(() => {});
  try {
    const { data: me } = await api.post<ServerMe>(path, body);
    await show(me, forget);
    return me;
  } catch (error) {
    // Without an answer the server can still have done it. So show what it has now.
    if (error instanceof ApiError && error.status === 0) await showCurrent().catch(() => {});
    throw error;
  }
}

async function show(me: ServerMe, forget: Forget) {
  if (getUser()?.userId !== me.userId) return; // Someone else can be signed in by now.
  forget(me.userId);
  setMe(me);
  await Promise.all([
    refreshBinder(),
    queryClient.invalidateQueries({
      predicate: ({ queryKey }) => queryKey[0] !== queryKeys.binder[0],
    }),
  ]);
}

async function showCurrent() {
  const { data: me } = await api.get<ServerMe>('/me');
  await show(me, removeDaily);
}

// Only the cards of the day: after one day back, the saved ones are of a later day. The rest stays, as at a
// real midnight.
export const moveDay = (deltaDays: 1 | -1) => run('/debug/time', removeDaily, { deltaDays });

// Everything, also the answers and a card not revealed yet: the server deleted that card.
export const resetToday = () => run('/debug/reset-today', storage.removeUserFiles);
// A new account then starts with the introduction again, because the server says so.
export const resetAccount = () => run('/debug/reset-account', storage.removeUserFiles);
