import * as SecureStore from 'expo-secure-store';
import { createMMKV } from 'react-native-mmkv';

const mmkv = createMMKV();

export const storage = {
  getString: (key: string) => mmkv.getString(key),
  setString: (key: string, value: string) => mmkv.set(key, value),

  getJson<T>(key: string): T | undefined {
    const text = mmkv.getString(key);
    return text === undefined ? undefined : (JSON.parse(text) as T);
  },
  setJson: (key: string, value: unknown) => mmkv.set(key, JSON.stringify(value)),

  remove: (key: string) => mmkv.remove(key),
};

const TOKEN_KEY = 'token';

export const tokenStorage = {
  get: () => SecureStore.getItemAsync(TOKEN_KEY),
  set: (token: string) => SecureStore.setItemAsync(TOKEN_KEY, token),
  remove: () => SecureStore.deleteItemAsync(TOKEN_KEY),
};
