import { getCalendars } from 'expo-localization';
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { DAY, HOUR, dayKey, toWallClock } from './day';
import { storage } from './storage';

// The phone's timezone, but the server's clock. The gap between the two clocks is saved, so a wrong phone
// clock gives the right day, also offline. A clock changed while offline does change the day, until the next
// answer of the server. The gap includes the days moved with the debug routes.
const GAP_KEY = 'serverClockGap';
const listeners = new Set<() => void>();

const toServerTime = (phoneTime: number) => phoneTime + (storage.getJson<number>(GAP_KEY) ?? 0);

export const getNow = () => toServerTime(Date.now());
export const getTimeZone = () => getCalendars()[0].timeZone ?? undefined; // Asked each time: it changes on a trip.

export const getToday = () => dayKey(getNow(), getTimeZone());

// The day it was at a moment of the phone's clock, in the timezone of that moment.
export const getDayAt = (phoneTime: number, timeZone?: string) =>
  dayKey(toServerTime(phoneTime), timeZone);

// Called with every answer that has the server's time.
export function syncClock(serverTime: string) {
  storage.setJson(GAP_KEY, Date.parse(serverTime) - Date.now());
  listeners.forEach((listener) => listener());
}

// At least every hour, because the timezone or the summer time can change before midnight.
function msToNextCheck(): number {
  const sinceMidnight = toWallClock(getNow(), getTimeZone()) % DAY;
  return Math.min(DAY - sinceMidnight, HOUR);
}

// Calls `onChange` now, when `msToNext` says so, and when the app is opened or the clock is corrected.
// It has one timer. The answer is the function that stops it.
export function watchClock(onChange: () => void, msToNext: () => number) {
  let timer: ReturnType<typeof setTimeout>;
  const check = () => {
    clearTimeout(timer);
    timer = setTimeout(check, msToNext());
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

const subscribe = (onChange: () => void) => watchClock(onChange, msToNextCheck);

// The day of the user, always up to date.
export const useToday = () => useSyncExternalStore(subscribe, getToday);
