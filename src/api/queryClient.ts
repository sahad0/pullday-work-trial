import NetInfo from '@react-native-community/netinfo';
import { focusManager, onlineManager, QueryClient } from '@tanstack/react-query';
import { AppState } from 'react-native';

import { FRESH_FOR } from './cacheTimes';
import { ApiError } from './errors';

// Tells the queries when the internet comes back, and when the app is opened again.
onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => setOnline(state.isConnected ?? true)),
);
AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));

const MAX_RETRIES = 2;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: FRESH_FOR.me,
      refetchOnReconnect: true, // Only what is old.
      refetchOnWindowFocus: false, // Only /me asks again when the app is opened, to save requests.
      retry: (failures, error) => {
        // A 4xx answer will be the same next time.
        const refused = error instanceof ApiError && error.status >= 400 && error.status < 500;
        return !refused && failures < MAX_RETRIES;
      },
    },
  },
});
