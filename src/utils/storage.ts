import * as SecureStore from 'expo-secure-store';
import { createMMKV } from 'react-native-mmkv';

const mmkv = createMMKV();

// The name of a file that belongs to one user.
export const userKey = (userId: string, name: string) => `user:${userId}:${name}`;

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
  removeAll: () => mmkv.clearAll(),

  // Everything saved with userKey, for signing out.
  removeUserFiles(userId: string) {
    const start = userKey(userId, '');
    mmkv
      .getAllKeys()
      .filter((key) => key.startsWith(start))
      .forEach((key) => mmkv.remove(key));
  },
};

const TOKEN_KEY = 'token';

export const tokenStorage = {
  // Waits for the phone's keystore, so the first render already knows if someone is signed in.
  get: () => SecureStore.getItem(TOKEN_KEY),
  set: (token: string) => SecureStore.setItemAsync(TOKEN_KEY, token),
  remove: () => SecureStore.deleteItemAsync(TOKEN_KEY),
};
