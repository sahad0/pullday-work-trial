import { useState } from 'react';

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
  const { data, isPlaceholderData, isPaused, isFetching, hasNextPage, isFetchNextPageError } = binder;
  // While a new search loads, the old cards stay. Offline it cannot load, so they would be wrong.
  const cards = data && !(isPlaceholderData && isPaused) ? data.cards : [];
  const settled = data !== undefined && !isPlaceholderData; // these are the cards that were asked for

  const loadMore = () => {
    // Not during another request, and not after a failure: then the footer has a Retry button.
    if (hasNextPage && !isFetching && !isPaused && !isFetchNextPageError) binder.fetchNextPage();
  };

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
    oldCards: binder.isRefetchError || (refreshing && isPaused),
    offline: isPaused,
    loading: isFetching,
    hasMore: cards.length > 0 && hasNextPage,
    moreFailed: isFetchNextPageError,
    loadMore,
    showMore: () => binder.fetchNextPage(),
    retry: () => binder.refetch(),
    refreshing: refreshing && !isPaused,
    pullToRefresh,
  };
}
