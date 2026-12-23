import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { getCard } from '@/api/localServer';
import { queryKeys } from '@/api/queryKeys';
import type { ServerCard } from '@/api/types';
import { findBinderCard, type BinderCard } from '@/features/collection/useBinder';
import { useCollection } from '@/features/collection/useCollection';

const ONE_DAY = 24 * 60 * 60 * 1000;

export type KnownCard = ServerCard | BinderCard;

// The row the binder already has is enough for the whole page: the name, the rarity and the small
// picture. So the page is there at once, and the server only adds the large picture.
export function useCard(id: string) {
  const request = useQuery({
    queryKey: queryKeys.card(id),
    queryFn: () => getCard(id),
    staleTime: ONE_DAY,
    networkMode: 'always',
  });
  const [tile] = useState(() => findBinderCard(id));

  const collection = useCollection();
  const acquired = collection.data?.items.find((item) => item.cardId === id);
  // Nobody loses a card, so one place that says "owned" is enough. Undefined: not known.
  let owned: boolean | undefined;
  if (acquired || tile?.owned) owned = true;
  else if (tile || collection.data) owned = false;

  // From a link there is no row. Then the card waits for the collection too, so the page does not first
  // show the colours of a card that is missing.
  const linked = collection.isPending ? undefined : request.data;

  return {
    card: tile ?? linked,
    largeUrl: request.data?.largeUrl,
    owned,
    acquiredDay: acquired?.acquiredDay,
    request,
  };
}
