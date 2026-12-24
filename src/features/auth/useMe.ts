import { useQuery } from '@tanstack/react-query';

import { FRESH_FOR } from '@/api/cacheTimes';
import { api } from '@/api/client';
import { queryClient } from '@/api/queryClient';
import { queryKeys } from '@/api/queryKeys';
import type { ServerMe } from '@/api/types';

import { getUser, getUserSavedAt, updateUser } from './session';

export function useMe() {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: async ({ signal }) => {
      const { data } = await api.get<ServerMe>('/me', { signal });
      updateUser(data);
      return data;
    },
    // The saved answer, with its real age, so an old one is still asked again.
    initialData: getUser,
    initialDataUpdatedAt: getUserSavedAt,
    staleTime: FRESH_FOR.me,
    // A time in the future: the phone's clock was set back. Without 'always' it would count as fresh for hours.
    refetchOnWindowFocus: ({ state }) => (state.dataUpdatedAt > Date.now() ? 'always' : true),
  });
}

// For the other routes that return or change Me.
export function setMe(me: ServerMe) {
  updateUser(me);
  queryClient.setQueryData(queryKeys.me, me);
}
