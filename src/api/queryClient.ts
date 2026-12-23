import NetInfo from '@react-native-community/netinfo';
import { focusManager, onlineManager, QueryClient } from '@tanstack/react-query';
import { AppState } from 'react-native';

import { ApiError } from './errors';

// Refetch old data when the internet comes back, and when the app is opened again.
onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => setOnline(state.isConnected ?? true)),
);
AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));

const MAX_RETRIES = 2;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: (failures, error) => {
        // A 4xx answer will be the same next time.
        const refused = error instanceof ApiError && error.status >= 400 && error.status < 500;
        return !refused && failures < MAX_RETRIES;
      },
    },
  },
});
