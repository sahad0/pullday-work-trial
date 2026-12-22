import axios, { isAxiosError } from 'axios';

import { clearSession, getToken } from '@/features/auth/session';
import { storage } from '@/utils/storage';

import { toApiError } from './errors';

const DEFAULT_BASE_URL = 'https://hufoygzgcupmvtczgucs.supabase.co/functions/v1/api';
const BASE_URL_KEY = 'apiBaseUrl';

export const api = axios.create({ timeout: 15_000 });

api.interceptors.request.use((config) => {
  config.baseURL = storage.getString(BASE_URL_KEY) ?? DEFAULT_BASE_URL;
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(undefined, (error: unknown) => {
  // Only when the refused token is still the current one. A wrong password is also a 401,
  // and a late answer to an old token must not end a newer session.
  if (isAxiosError(error) && error.response?.status === 401) {
    const token = getToken();
    if (token && error.config?.headers.Authorization === `Bearer ${token}`) clearSession();
  }
  return Promise.reject(toApiError(error));
});
