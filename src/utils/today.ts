import { getCalendars } from 'expo-localization';
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { DAY, dayKey, toWallClock } from './day';
import { storage } from './storage';

// The phone's timezone, but the server's clock. The gap between the two clocks is saved, so a wrong phone
// clock gives the right day, also offline. A clock changed while offline does change the day, until the next
// answer of the server. The gap includes the days moved with the debug routes.
const GAP_KEY = 'serverClockGap';
const HOUR = 60 * 60_000;
const listeners = new Set<() => void>();

const now = () => Date.now() + (storage.getJson<number>(GAP_KEY) ?? 0);
const getTimeZone = () => getCalendars()[0].timeZone ?? undefined; // Asked each time: it changes on a trip.

export const getToday = () => dayKey(now(), getTimeZone());

// Called with every answer that has the server's time.
export function syncClock(serverTime: string) {
  storage.setJson(GAP_KEY, Date.parse(serverTime) - Date.now());
  listeners.forEach((listener) => listener());
}

// At least every hour, because the timezone or the summer time can change before midnight.
function msToNextCheck(): number {
  const sinceMidnight = toWallClock(now(), getTimeZone()) % DAY;
  return Math.min(DAY - sinceMidnight, HOUR);
}

function subscribe(onChange: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  // Looks at the clock now, and again later, at the latest at the next midnight.
  const check = () => {
    clearTimeout(timer);
    timer = setTimeout(check, msToNextCheck());
    onChange();
  };
  check();
  listeners.add(check);
  // A sleeping app misses its timer.
  const appState = AppState.addEventListener('change', (state) => {
    if (state === 'active') check();
  });

  return () => {
    clearTimeout(timer);
    listeners.delete(check);
    appState.remove();
  };
}

// The day of the user, always up to date.
export const useToday = () => useSyncExternalStore(subscribe, getToday);
