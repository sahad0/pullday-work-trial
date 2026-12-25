import {
  keepPreviousData,
  onlineManager,
  useInfiniteQuery,
  type InfiniteData,
} from '@tanstack/react-query';

import { FRESH_FOR, KEPT_FOR } from '@/api/cacheTimes';
import { api } from '@/api/client';
import { queryClient } from '@/api/queryClient';
import { queryKeys } from '@/api/queryKeys';
import type { ServerTile, ServerTilePage } from '@/api/types';
import { getUser } from '@/features/auth/session';
import { formatCardName } from '@/utils/format';

import { SORTS, type Filter, type SortOption } from './binder';
import { loadBinder, saveBinder } from './savedBinder';

const PAGE_SIZE = 100; // 50 rows, and the most the server allows.

export type BinderCard = ServerTile & { name: string }; // the name to show
export type BinderPage = Omit<ServerTilePage, 'items'> & { items: BinderCard[] };
type BinderQuery = { q: string; filter: Filter; sort: SortOption };

// The cards of the binder, page by page. The server searches, filters and sorts.
export function useBinder({ q, filter, sort }: BinderQuery) {
  const isSaved = q === '' && sort.key === SORTS[0].key; // Only these lists are saved on the phone.

  return useInfiniteQuery({
    queryKey: queryKeys.binderList({ q, filter, sort: sort.key }),
    // The signal cancels a search that is no longer needed.
    queryFn: async ({ pageParam: cursor, signal }): Promise<BinderPage> => {
      const params = { view: 'tile', limit: PAGE_SIZE, q, filter, ...sort.params, cursor };
      const user = getUser();
      const { data } = await api.get<ServerTilePage>('/cards', { params, signal });
      // Here and not in the tile, so each name is formatted once.
      const page = {
        ...data,
        items: data.items.map((card) => ({ ...card, name: formatCardName(card.cardName) })),
      };
      // Not when this user signed out while it loaded.
      if (isSaved && !cursor && user && user.userId === getUser()?.userId)
        saveBinder(user.userId, filter, page);
      return page;
    },
    // The saved page counts as never loaded, so the server is always asked, and its answer replaces it.
    initialData: () => {
      const page = isSaved ? loadBinder(filter) : undefined;
      return page && { pages: [page], pageParams: [null] };
    },
    initialDataUpdatedAt: 0,
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.nextCursor,
    select: joinPages,
    placeholderData: keepPreviousData,
    staleTime: FRESH_FOR.binder,
    gcTime: q ? KEPT_FOR.search : KEPT_FOR.binder,
  });
}

// Loads the open list again. The other lists are only marked as old, and load again when they are opened.
export function refreshBinder() {
  // A refresh asks for every loaded page again, up to 20 requests. So first only page one is kept, and the
  // others come back on scroll. Not offline: then the pages could not come back.
  if (onlineManager.isOnline()) {
    for (const [key, list] of queryClient.getQueriesData<InfiniteData<BinderPage>>({
      queryKey: queryKeys.binder,
    })) {
      if (!list) continue;
      const firstPage = { pages: list.pages.slice(0, 1), pageParams: list.pageParams.slice(0, 1) };
      // It keeps its old time. Without it, a page saved on the phone would count as just loaded.
      queryClient.setQueryData(key, firstPage, {
        updatedAt: queryClient.getQueryState(key)?.dataUpdatedAt,
      });
    }
  }
  return queryClient.invalidateQueries({ queryKey: queryKeys.binder, refetchType: 'active' });
}

function joinPages({ pages }: InfiniteData<BinderPage>) {
  return { cards: pages.flatMap((page) => page.items), counts: pages[0].counts };
}
