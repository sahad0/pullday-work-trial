import { useQuery } from '@tanstack/react-query';

import { getMe } from '@/api/localServer';
import { queryKeys } from '@/api/queryKeys';

export function useMe() {
  // 'always' because the local data needs no internet. Remove it with the real server.
  return useQuery({ queryKey: queryKeys.me, queryFn: getMe, networkMode: 'always' });
}
