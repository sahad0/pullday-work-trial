import { useMMKVObject } from 'react-native-mmkv';

import { storage } from '@/utils/storage';

import { isTime } from './time';

type Reminder = { on: boolean; time: string }; // time is "20:00"

const DEFAULT_REMINDER: Reminder = { on: false, time: '20:00' };

// Not made with userKey, because signing out removes those files. This choice stays on the phone for the
// next time the same user signs in. No file means: never asked.
const keyFor = (userId: string) => `reminder:${userId}`;

export const readReminder = (userId: string) => storage.getJson<Reminder>(keyFor(userId));

// The wheels and the schedule need a real time, so anything else becomes the default time.
function withDefaults(reminder?: Reminder): Reminder {
  if (!reminder) return DEFAULT_REMINDER;
  return isTime(reminder.time) ? reminder : { ...reminder, time: DEFAULT_REMINDER.time };
}

// Changes one part. The other part is read from the file now, because what is on the screen can be old.
export const changeReminder = (userId: string, change: Partial<Reminder>) =>
  storage.setJson(keyFor(userId), { ...withDefaults(readReminder(userId)), ...change });

// Follows the saved file.
export function useSavedReminder(userId: string): Reminder {
  const [reminder] = useMMKVObject<Reminder>(keyFor(userId));
  return withDefaults(reminder);
}
