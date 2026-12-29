import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { FRESH_FOR, KEPT_FOR } from '@/api/cacheTimes';
import { api } from '@/api/client';
import { useIsOffline } from '@/api/queryClient';
import { queryKeys } from '@/api/queryKeys';
import type { ServerCard, ServerCardPage } from '@/api/types';
import { findTappedCard } from '@/features/collection/openCard';
import type { BinderCard } from '@/features/collection/useBinder';
import { useCollection } from '@/features/collection/useCollection';
import { findSavedReward } from '@/features/daily/savedDaily';

export type KnownCard = ServerCard | BinderCard;

// The row of the tile that was tapped is enough for the whole page: the name, the rarity and the small
// picture. So the page is there at once, and the server only adds the large picture and the facts.
// `fromTile`: opened by a tap on a tile, and not from a link.
export function useCard(id: string, fromTile: boolean) {
  const request = useQuery({
    queryKey: queryKeys.card(id),
    queryFn: async ({ signal }) => (await api.get<ServerCardPage>(`/cards/${id}`, { signal })).data,
    // Today links to this card, also offline. It counts as old, because only this route has the set of a card.
    initialData: (): ServerCardPage | undefined => findSavedReward(id),
    initialDataUpdatedAt: 0,
    staleTime: FRESH_FOR.card,
    gcTime: KEPT_FOR.card,
    networkMode: 'always', // Without internet it fails, so the page can say so instead of waiting.
  });
  const [tile] = useState(() => (fromTile ? findTappedCard(id) : undefined));

  const collection = useCollection();
  const acquired = collection.data?.find((item) => item.cardId === id);
  // Nobody loses a card, so one place that says "owned" is enough. Undefined: not known.
  let owned: boolean | undefined;
  if (acquired || tile?.owned) owned = true;
  else if (tile || collection.data) owned = false;

  // From a link there is no tile. Then the card waits for the collection too, so the page does not first
  // show the colours of a card that is missing.
  const linked = collection.isLoading ? undefined : request.data;

  return {
    card: tile ?? linked,
    largeUrl: request.data?.largeUrl,
    facts: request.data,
    owned,
    acquiredDay: acquired?.acquiredDay,
    request,
    offline: useIsOffline(request.error),
  };
}
