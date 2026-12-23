import { keepPreviousData, useInfiniteQuery, type InfiniteData } from '@tanstack/react-query';

import { api } from '@/api/client';
import { queryClient } from '@/api/queryClient';
import { queryKeys } from '@/api/queryKeys';
import type { ServerTile, ServerTilePage } from '@/api/types';
import { formatCardName } from '@/utils/format';

import type { Filter, SortOption } from './binder';

const PAGE_SIZE = 60; // 20 rows. The server allows up to 100.

export type BinderCard = ServerTile & { name: string }; // the name to show
type BinderPage = Omit<ServerTilePage, 'items'> & { items: BinderCard[] };
type BinderQuery = { q: string; filter: Filter; sort: SortOption };

// The cards of the binder, page by page. The server searches, filters and sorts.
export function useBinder({ q, filter, sort }: BinderQuery) {
  return useInfiniteQuery({
    queryKey: queryKeys.binderList({ q, filter, sort: sort.key }),
    // The signal cancels a search that is no longer needed.
    queryFn: async ({ pageParam: cursor, signal }): Promise<BinderPage> => {
      const params = { view: 'tile', limit: PAGE_SIZE, q, filter, ...sort.params, cursor };
      const { data } = await api.get<ServerTilePage>('/cards', { params, signal });
      // Here and not in the tile, so each name is formatted once.
      return { ...data, items: data.items.map((card) => ({ ...card, name: formatCardName(card.cardName) })) };
    },
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
    select: joinPages,
    placeholderData: keepPreviousData,
    // A refresh loads every page again, so it only happens after a new card or a pull down.
    staleTime: Infinity,
  });
}

// A card from the list that is on the screen now, so its own page can show it at once. Only that list:
// the lists of older searches are not refreshed.
export function findBinderCard(id: string): BinderCard | undefined {
  return queryClient
    .getQueriesData<InfiniteData<BinderPage>>({ queryKey: queryKeys.binder, type: 'active' })
    .flatMap(([, list]) => list?.pages ?? [])
    .flatMap((page) => page.items)
    .find((card) => card.id === id);
}

function joinPages({ pages }: InfiniteData<BinderPage>) {
  return { cards: pages.flatMap((page) => page.items), counts: pages[0].counts };
}
