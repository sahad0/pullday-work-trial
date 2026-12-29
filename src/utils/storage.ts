import * as SecureStore from 'expo-secure-store';
import { createMMKV } from 'react-native-mmkv';

const mmkv = createMMKV();

// The answers of a challenge. The UI thread writes them, so a swipe is saved also while JS is busy. A file of its
// own, because MMKV tells the hooks about each write (useMMKVObject), and its list of hooks is not safe to use from
// two threads. So never use such a hook on this file.
export const answersFile = createMMKV({ id: 'answers' });

// Older builds kept the answers in the first file. They move once, so an update in the middle of a challenge goes on
// at the same card. Here, because this runs before any screen and any swipe.
const OLD_ANSWERS = /:answers:\d{4}-\d{2}-\d{2}$/;
for (const key of mmkv.getAllKeys().filter((name) => OLD_ANSWERS.test(name))) {
  const answers = mmkv.getString(key);
  // Not over newer answers: the app can be killed between these two lines.
  if (answers !== undefined && !answersFile.contains(key)) answersFile.set(key, answers);
  mmkv.remove(key);
}

const files = [mmkv, answersFile];

// The name of a file that belongs to one user.
export const userKey = (userId: string, name: string) => {
  'worklet';
  return `user:${userId}:${name}`;
};

export const storage = {
  getString: (key: string) => mmkv.getString(key),
  setString: (key: string, value: string) => mmkv.set(key, value),

  getJson<T>(key: string): T | undefined {
    const text = mmkv.getString(key);
    return text === undefined ? undefined : (JSON.parse(text) as T);
  },
  setJson: (key: string, value: unknown) => mmkv.set(key, JSON.stringify(value)),

  remove: (key: string) => mmkv.remove(key),

  // Everything of every user, also the settings of this phone.
  removeAll: () => files.forEach((file) => file.clearAll()),

  // Everything saved with userKey, for signing out.
  removeUserFiles(userId: string) {
    const start = userKey(userId, '');
    for (const file of files) {
      file
        .getAllKeys()
        .filter((key) => key.startsWith(start))
        .forEach((key) => file.remove(key));
    }
  },
};

const TOKEN_KEY = 'token';

export const tokenStorage = {
  // Waits for the phone's keystore, so the first render already knows if someone is signed in.
  get: () => SecureStore.getItem(TOKEN_KEY),
  set: (token: string) => SecureStore.setItemAsync(TOKEN_KEY, token),
  remove: () => SecureStore.deleteItemAsync(TOKEN_KEY),
};
