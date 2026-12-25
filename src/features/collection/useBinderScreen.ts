import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { useIsOffline } from '@/api/queryClient';

import type { Filter } from './binder';
import { refreshBinder, useBinder } from './useBinder';
import { useDebounced } from './useDebounced';
import { useSort } from './useSort';

export type BinderScreen = ReturnType<typeof useBinderScreen>;

// Everything the binder knows and does. How it looks is in CollectionScreen.
export function useBinderScreen() {
  const { sort } = useSort();
  const [filter, setFilter] = useState<Filter>('all');
  const [text, setText] = useState('');
  const query = useDebounced(text).trim();
  const [refreshing, setRefreshing] = useState(false);

  const binder = useBinder({ q: query, filter, sort });
  const { data, isPlaceholderData, isPaused, isFetching, hasNextPage, isFetchNextPageError } =
    binder;
  const offline = useIsOffline(binder.error);
  // While a new search loads, the old cards stay. Offline it cannot load, so they would be wrong.
  const cards = data && !(isPlaceholderData && isPaused) ? data.cards : [];
  const settled = data !== undefined && !isPlaceholderData; // these are the cards that were asked for
  const fromPhone = settled && binder.dataUpdatedAt === 0; // saved ones, not from the server yet

  // The end was reached while page one was still the saved one, or offline. The next page then loads by itself.
  const wantsMore = useRef(false);
  const notReady = fromPhone || isPaused;

  const loadMore = () => {
    if (notReady) wantsMore.current = true;
    // Not during another request, and not after a failure: then the footer has a Retry button.
    else if (hasNextPage && !isFetching && !isFetchNextPageError) binder.fetchNextPage();
  };

  const loadWanted = useEffectEvent(loadMore);
  useEffect(() => {
    if (notReady || isFetching || !wantsMore.current) return;
    wantsMore.current = false;
    loadWanted();
  }, [notReady, isFetching]);

  const pullToRefresh = async () => {
    setRefreshing(true);
    await refreshBinder();
    setRefreshing(false);
  };

  return {
    filter,
    setFilter,
    text,
    setText,
    query,
    sort: sort.key,
    cards,
    counts: data?.counts,
    settled,
    failed: binder.isError || isPaused,
    oldCards: cards.length > 0 && (offline || binder.isRefetchError),
    offline,
    paused: isPaused, // It goes on by itself when the internet is back.
    loading: isFetching,
    hasMore: cards.length > 0 && hasNextPage,
    moreFailed: isFetchNextPageError,
    loadMore,
    // Never a new page below a saved one: the list would then count as fresh.
    showMore: () => (fromPhone ? binder.refetch() : binder.fetchNextPage()),
    retry: () => binder.refetch(),
    refreshing: (refreshing && !isPaused) || (fromPhone && isFetching),
    pullToRefresh,
  };
}
