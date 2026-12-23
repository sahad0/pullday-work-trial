import { useQuery } from '@tanstack/react-query';

import { getCollection } from '@/api/localServer';
import { queryKeys } from '@/api/queryKeys';

export function useCollection() {
  return useQuery({ queryKey: queryKeys.collection, queryFn: getCollection, networkMode: 'always' });
}
