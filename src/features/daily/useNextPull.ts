import { useCallback, useSyncExternalStore } from 'react';

import { getNow, getTimeZone, watchClock } from '@/utils/today';

import { nextPull } from './nextPull';

// The hours until the next pull. It does not tick: it looks again when the number changes, and when the app
// is opened.
export function useNextPull(day: string): number {
  const look = useCallback(() => nextPull(getNow(), day, getTimeZone()), [day]);
  const subscribe = useCallback(
    (onChange: () => void) => watchClock(onChange, () => look().changesIn),
    [look],
  );
  return useSyncExternalStore(subscribe, () => look().hours);
}
