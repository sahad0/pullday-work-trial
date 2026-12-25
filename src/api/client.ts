import axios, { isAxiosError, type AxiosResponse } from 'axios';

import { clearSession, getToken } from '@/features/auth/session';
import { storage } from '@/utils/storage';
import { syncClock } from '@/utils/today';

import { toApiError, unreachable } from './errors';
import { isJsonObject } from './isJsonObject';

export const DEFAULT_BASE_URL = 'https://hufoygzgcupmvtczgucs.supabase.co/functions/v1/api';
const BASE_URL_KEY = 'apiBaseUrl';

// The developer menu can point the app at another server.
export const getBaseUrl = () => storage.getString(BASE_URL_KEY) ?? DEFAULT_BASE_URL;
export const setBaseUrl = (url: string) => storage.setString(BASE_URL_KEY, url);

// no-store: TanStack Query is the only cache. Android also keeps answers, and gives an old one again when the
// phone's clock was set back.
export const api = axios.create({ timeout: 15_000, headers: { 'Cache-Control': 'no-store' } });

api.interceptors.request.use(
  (config) => {
    config.baseURL = getBaseUrl();
    const token = getToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  null,
  // At the moment of the call. By default it runs a little later, and then the sign-out request of a
  // changed server would take the token to the new one.
  { synchronous: true },
);

function onAnswer(response: AxiosResponse) {
  if (!isJsonObject(response.data)) throw unreachable();
  // /me, /daily and the debug routes send the server's time.
  if (response.data.serverTime) syncClock(response.data.serverTime);
  return response;
}

function onError(error: unknown) {
  // Only when the refused token is still the current one. A wrong password is also a 401,
  // and a late answer to an old token must not end a newer session.
  if (isAxiosError(error) && error.response?.status === 401) {
    const token = getToken();
    if (token && error.config?.headers.Authorization === `Bearer ${token}`) clearSession();
  }
  return Promise.reject(toApiError(error));
}

api.interceptors.response.use(onAnswer, onError);
