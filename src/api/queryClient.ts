import { QueryClient } from '@tanstack/react-query';

import { ApiError } from './errors';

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
