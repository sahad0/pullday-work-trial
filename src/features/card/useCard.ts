import { useQuery } from '@tanstack/react-query';

import { getCard } from '@/api/localServer';
import { queryKeys } from '@/api/queryKeys';

const ONE_DAY = 24 * 60 * 60 * 1000;

export function useCard(id: string) {
  const request = useQuery({
    queryKey: queryKeys.card(id),
    queryFn: () => getCard(id),
    staleTime: ONE_DAY,
    networkMode: 'always',
  });

  return { card: request.data, request };
}
