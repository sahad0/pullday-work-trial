import { getCalendars } from 'expo-localization';

import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import { queryClient } from '@/api/queryClient';
import { queryKeys } from '@/api/queryKeys';
import type { ServerMe } from '@/api/types';

import { getUser } from './session';
import { setMe } from './useMe';

// Tells the server when the phone is in another timezone. Returns true only when the server changed it.
// Only sendPending calls this, so a timezone and a finished day are never sent at the same time.
export async function sendTimezone(): Promise<boolean> {
  const user = getUser();
  const { timeZone } = getCalendars()[0];
  if (!user || !timeZone || user.timezone === timeZone) return false;
  try {
    const { data } = await api.put<ServerMe>('/me/timezone', { timezone: timeZone });
    if (getUser()?.userId !== data.userId) return false; // Someone else can be signed in by now.
    // The day of the server can be another one now. An answer still on its way can have the old one.
    const asked = [queryKeys.me, queryKeys.allDaily];
    await Promise.all(asked.map((queryKey) => queryClient.cancelQueries({ queryKey })));
    setMe(data);
    queryClient.invalidateQueries({ queryKey: queryKeys.allDaily });
    return data.timezone !== user.timezone;
  } catch (error) {
    // A zone the server does not know stays unknown. That must not hold back a finished day for ever.
    if (error instanceof ApiError && error.code === 'invalid_timezone') return false;
    throw error;
  }
}
