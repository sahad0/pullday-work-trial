import { api } from '@/api/client';
import { isUnknownTimezone } from '@/api/errors';
import { queryClient } from '@/api/queryClient';
import type { Session } from '@/api/contract';
import type { ServerMe } from '@/api/types';
import { collectionQuery } from '@/features/collection/useCollection';
import { dailyQuery } from '@/features/daily/useDaily';
import { storage } from '@/utils/storage';
import { getTimeZone, getToday } from '@/utils/today';

import { clearSession, getToken, getUser, saveSession } from './session';

type Credentials = { email: string; password: string };

function bearer(token: string) {
  return { headers: { Authorization: `Bearer ${token}` } };
}

export async function signIn({ email, password }: Credentials) {
  // Without a timezone the server keeps the one it already has.
  const login = (timezone?: string) =>
    api.post<Session>('/auth/login', { email, password, timezone });
  const { data: session } = await login(getTimeZone()).catch((error) => {
    if (isUnknownTimezone(error)) return login();
    throw error;
  });
  const { data: user } = await api.get<ServerMe>('/me', bearer(session.token));
  await saveSession(session.token, user);
  // Today asks for these too. Asked now, they are often there before it opens. staleTime 0: also when an
  // expired login left saved ones on the phone, because those can be old.
  queryClient.prefetchQuery({ ...dailyQuery(getToday()), staleTime: 0 });
  queryClient.prefetchQuery({ ...collectionQuery, staleTime: 0 });
}

export function signOut() {
  const token = getToken();
  const user = getUser();
  if (!token || !user) return;
  clearSession();
  storage.removeUserFiles(user.userId);
  // Not awaited, so signing out also works offline.
  api.post('/auth/logout', undefined, bearer(token)).catch(() => {});
}
