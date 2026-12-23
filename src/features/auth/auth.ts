import { getCalendars } from 'expo-localization';

import { api } from '@/api/client';
import type { Me, Session } from '@/api/contract';
import { resetSeedAccount } from '@/api/localServer';

import { clearSession, getToken, loadSavedSession, saveSession, updateUser } from './session';

type Credentials = { email: string; password: string };

function bearer(token: string) {
  return { headers: { Authorization: `Bearer ${token}` } };
}

export async function signIn({ email, password }: Credentials) {
  // Without a timezone the server keeps the one it already has.
  const timezone = getCalendars()[0].timeZone ?? undefined;
  const { data: session } = await api.post<Session>('/auth/login', { email, password, timezone });
  const { data: user } = await api.get<Me>('/me', bearer(session.token));
  resetSeedAccount(user.email); // Temporary, goes away with localServer.ts.
  await saveSession(session.token, user);
}

export async function restoreSession() {
  await loadSavedSession();
  const token = getToken();
  if (!token) return;

  try {
    const { data: user } = await api.get<Me>('/me');
    if (getToken() === token) updateUser(user);
  } catch {
    // Offline: keep the saved user. A refused token was already cleared by the API client.
  }
}

export function signOut() {
  const token = getToken();
  if (!token) return;
  clearSession();
  // Not awaited, so signing out also works offline.
  api.post('/auth/logout', undefined, bearer(token)).catch(() => {});
}
