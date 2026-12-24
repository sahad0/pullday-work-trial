import { queryOptions, useQuery } from '@tanstack/react-query';

import { FRESH_FOR } from '@/api/cacheTimes';
import { api } from '@/api/client';
import { queryKeys } from '@/api/queryKeys';
import type { ServerCollection } from '@/api/types';
import { getUser } from '@/features/auth/session';

import { loadCollection, saveCollection } from './savedCollection';

// The day each card was won. Only this route has it: the week on Today and the date on a card need it.
export const collectionQuery = queryOptions({
  queryKey: queryKeys.collection,
  queryFn: async ({ signal }) => {
    const { data } = await api.get<ServerCollection>('/collection', { signal });
    const user = getUser();
    if (user) saveCollection(user.userId, data.items);
    return data.items;
  },
  initialData: loadCollection,
  staleTime: FRESH_FOR.untilChanged,
});

export const useCollection = () => useQuery(collectionQuery);
