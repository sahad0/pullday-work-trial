// This file must not import the API client: the client imports this file for the token.
import { useSyncExternalStore } from 'react';

import { queryClient } from '@/api/queryClient';
import type { ServerMe } from '@/api/types';
import { addFinishedDays } from '@/features/daily/progress';
import { storage, tokenStorage, userKey } from '@/utils/storage';

// The signed-in user is the last answer of /me. It is saved, so Today opens at once and offline.
type SavedMe = { user: ServerMe; savedAt: number };

// Only after signing in with the introduction already done: the sign-in picture flies to Today, and then
// it has landed there. Opening the app while signed in has no arrival.
type Arrival = 'flying' | 'landed';

type SessionState =
  { status: 'signedOut' } | ({ status: 'signedIn'; token: string; arrival?: Arrival } & SavedMe);

const ME_KEY = 'me';
// Saved on the phone too, so the introduction also stays away offline, before the server knows.
const onboardedKey = (userId: string) => userKey(userId, 'onboarded');

let state = readSavedSession();
// Before the first screen, so all of them already see a day that was finished right before the app was killed.
if (state.status === 'signedIn') addFinishedDays(state.user.userId);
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

// Only a clear "false" of the server shows the introduction.
export const isOnboarded = (user: ServerMe) =>
  user.onboarded !== false || storage.getString(onboardedKey(user.userId)) !== undefined;

// The accounts of README.md. The server has no field for this.
export const isTestAccount = (user: ServerMe) => user.email.endsWith('@pullday.test');

// Finished or skipped. sendOnboarded tells the server, as soon as Today is open.
export function completeOnboarding() {
  if (state.status !== 'signedIn') return;
  storage.setString(onboardedKey(state.user.userId), 'yes');
  setState({ ...state }); // The root layout sees the change and opens Today.
}

// The flight is over: the root layout opens Today.
export function completeFlight() {
  if (state.status === 'signedIn') setState({ ...state, arrival: 'landed' });
}

export const hasLanded = () => state.status === 'signedIn' && state.arrival === 'landed';

// What the root layout may show. 'onboarding' is signed in, with the introduction not finished yet.
// 'flying' is signed in, while the sign-in picture still turns into Today.
function getStatus(): SessionState['status'] | 'onboarding' | 'flying' {
  if (state.status === 'signedIn' && !isOnboarded(state.user)) return 'onboarding';
  if (state.status === 'signedIn' && state.arrival === 'flying') return 'flying';
  return state.status;
}

// For the root layout: it re-renders only when the status changes, not on every user update.
export function useSessionStatus() {
  return useSyncExternalStore(subscribe, getStatus);
}

export function getToken(): string | null {
  return state.status === 'signedIn' ? state.token : null;
}

export function getUser(): ServerMe | undefined {
  return state.status === 'signedIn' ? state.user : undefined;
}

// Follows the saved user, and never asks the server.
export const useUser = () => useSyncExternalStore(subscribe, getUser);

export function getUserSavedAt(): number | undefined {
  if (state.status !== 'signedIn') return undefined;
  // In the future when the phone's clock was set back. Then it counts as old, or /me would not be asked.
  return state.savedAt > Date.now() ? 0 : state.savedAt;
}

// Reads the phone only, so the app also opens signed in without internet.
function readSavedSession(): SessionState {
  try {
    const saved = storage.getJson<SavedMe>(ME_KEY);
    const token = saved && tokenStorage.get();
    return token ? { status: 'signedIn', token, ...saved } : { status: 'signedOut' };
  } catch {
    return { status: 'signedOut' };
  }
}

export async function saveSession(token: string, user: ServerMe) {
  await tokenStorage.set(token);
  const saved: SavedMe = { user, savedAt: Date.now() };
  storage.setJson(ME_KEY, saved);
  addFinishedDays(user.userId); // The same as at the start of the app: before the screens.
  setState({
    status: 'signedIn',
    token,
    ...saved,
    arrival: isOnboarded(user) ? 'flying' : undefined,
  });
}

export function updateUser(user: ServerMe) {
  // A late answer must not change the next user.
  if (state.status !== 'signedIn' || state.user.userId !== user.userId) return;
  const saved: SavedMe = { user, savedAt: Date.now() };
  storage.setJson(ME_KEY, saved);
  setState({ ...state, ...saved });
}

// Also when the login expired. The files of the user stay on the phone, under the user's id: a card that was
// not revealed yet and a half-done day are still there after signing in again. signOut removes them.
export function clearSession() {
  setState({ status: 'signedOut' });
  storage.remove(ME_KEY);
  queryClient.clear();
  // Without the saved user, a leftover token is ignored on the next launch.
  tokenStorage.remove().catch(() => {});
}
