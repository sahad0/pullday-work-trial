import { DEFAULT_BASE_URL, setBaseUrl } from '@/api/client';
import { signOut } from '@/features/auth/auth';
import { storage } from '@/utils/storage';

// http:// or https://, a host, and a path. No ?query or #hash: the path of each request comes after it.
const SERVER_URL = /^https?:\/\/[^\s/?#]+(\/[^\s?#]*)?$/i;

// What is wrong with a typed URL, or undefined.
export function checkServerUrl(url: string): string | undefined {
  if (!SERVER_URL.test(url)) return 'Enter a full URL, such as https://example.com/api';
  // Android blocks plain http in a release build.
  if (!__DEV__ && !/^https:/i.test(url)) return 'This build needs https://';
  return undefined;
}

// Another server has other users, other days and another clock, so nothing saved is right any more.
export function changeServer(url: string) {
  signOut(); // First, so the old server gets the sign-out request.
  storage.removeAll();
  if (url !== DEFAULT_BASE_URL) setBaseUrl(url);
}
