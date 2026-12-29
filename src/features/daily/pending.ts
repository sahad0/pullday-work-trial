import { useMMKVObject, useMMKVString } from 'react-native-mmkv';

import type { CompleteRequest } from '@/api/contract';
import { storage, userKey } from '@/utils/storage';
import { useToday } from '@/utils/today';

// A finished day that the server has not confirmed yet. `deckDay` is the day of its cards: `day` is one
// later when midnight passed during the challenge.
export type PendingCompletion = CompleteRequest & { deckDay: string };

// A list, but in normal use it has one day at most: the next challenge opens only after this one is sent and
// its card is seen (see ChallengeScreen). When a login expires it stays, and is sent after signing in again.
// Only signing out removes it.
const keyFor = (userId: string) => userKey(userId, 'pending');

export const readPending = (userId: string) =>
  storage.getJson<PendingCompletion[]>(keyFor(userId)) ?? [];

const save = (userId: string, list: PendingCompletion[]) => storage.setJson(keyFor(userId), list);

// A day that is in the list already is not added again.
export function addPending(userId: string, item: PendingCompletion) {
  const list = readPending(userId);
  if (list.some(({ requestId }) => requestId === item.requestId)) return;
  save(userId, [...list, item]);
}

export const removePending = (userId: string, requestId: string) =>
  save(
    userId,
    readPending(userId).filter((item) => item.requestId !== requestId),
  );

export const changePendingDay = (userId: string, requestId: string, day: string) =>
  save(
    userId,
    readPending(userId).map((item) => (item.requestId === requestId ? { ...item, day } : item)),
  );

// Follows the saved list.
export function usePending(userId: string): PendingCompletion[] {
  const [list] = useMMKVObject<PendingCompletion[]>(keyFor(userId));
  return list ?? [];
}

export const usePendingCount = (userId: string): number => usePending(userId).length;

// Is this day, or the day of these cards, still waiting for the server?
export const useIsPending = (userId: string, day: string): boolean =>
  usePending(userId).some((item) => item.day === day || item.deckDay === day);

// The day on which the server refused a finish. Today says so for the rest of that day, or until
// the next finish is sent.
const refusedKey = (userId: string) => userKey(userId, 'refusedOn');

export const markRefused = (userId: string, today: string) =>
  storage.setString(refusedKey(userId), today);

export const clearRefused = (userId: string) => storage.remove(refusedKey(userId));

export function useWasRefused(userId: string): boolean {
  const [refusedOn] = useMMKVString(refusedKey(userId));
  return useToday() === refusedOn;
}
