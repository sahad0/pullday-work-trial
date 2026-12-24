import { router } from 'expo-router';
import { useEffect } from 'react';

import { useSessionStatus } from '@/features/auth/session';

import { onNotificationTap } from './notifications';

// A tap on the reminder while the app is running goes to Today, from any screen. When the app was closed it
// starts on Today by itself. Signed out it opens the sign-in screen, so nothing is done then.
export function useOpenToday() {
  const signedIn = useSessionStatus() === 'signedIn';

  useEffect(() => {
    if (signedIn) return onNotificationTap(() => router.dismissTo('/'));
  }, [signedIn]);
}
