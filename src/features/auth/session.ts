// This file must not import the API client: the client imports this file for the token.
import { useSyncExternalStore } from 'react';

import type { Me } from '@/api/contract';
import { queryClient } from '@/api/queryClient';
import { storage, tokenStorage } from '@/utils/storage';

type SessionState =
  | { status: 'loading' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; token: string; user: Me };

const USER_KEY = 'user';

let state: SessionState = { status: 'loading' };
const listeners = new Set<() => void>();

function setState(next: SessionState) {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSession(): SessionState {
  return useSyncExternalStore(subscribe, () => state);
}

// For the root layout: it re-renders only when the status changes, not on every user update.
export function useSessionStatus(): SessionState['status'] {
  return useSyncExternalStore(subscribe, () => state.status);
}

export function getToken(): string | null {
  return state.status === 'signedIn' ? state.token : null;
}

// Reads the phone only, so the app also opens signed in without internet.
export async function loadSavedSession() {
  try {
    const token = await tokenStorage.get();
    const user = storage.getJson<Me>(USER_KEY);
    setState(token && user ? { status: 'signedIn', token, user } : { status: 'signedOut' });
  } catch {
    setState({ status: 'signedOut' });
  }
}

export async function saveSession(token: string, user: Me) {
  await tokenStorage.set(token);
  storage.setJson(USER_KEY, user);
  setState({ status: 'signedIn', token, user });
}

export function updateUser(user: Me) {
  if (state.status !== 'signedIn') return;
  storage.setJson(USER_KEY, user);
  setState({ ...state, user });
}

export function clearSession() {
  setState({ status: 'signedOut' });
  storage.remove(USER_KEY);
  queryClient.clear();
  // Without the saved user, a leftover token is ignored on the next launch.
  tokenStorage.remove().catch(() => {});
}
