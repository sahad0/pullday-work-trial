import { useCallback, useSyncExternalStore } from 'react';

import { getNow, getTimeZone, watchClock } from '@/utils/today';

import { nextPull } from './nextPull';

// The hours until the next pull. It does not tick: it looks again when the number changes, and when the app
// is opened.
export function useNextPull(day: string): number {
  const look = () => nextPull(getNow(), day, getTimeZone());
  const subscribe = useCallback((onChange: () => void) => watchClock(onChange, () => look().changesIn), [day]);
  return useSyncExternalStore(subscribe, () => look().hours);
}
