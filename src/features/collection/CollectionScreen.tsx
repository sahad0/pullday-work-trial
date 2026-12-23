import { FlashList, type ListRenderItem } from '@shopify/flash-list';
import { Tabs } from 'expo-router/js-tabs';
import { useCallback, useState } from 'react';
import { RefreshControl, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ErrorPill } from '@/components/ErrorPill';
import { StateView } from '@/components/StateView';
import { spacing, useTheme } from '@/theme';

import type { Filter } from './binder';
import { BinderFooter } from './BinderFooter';
import { BinderHeader } from './BinderHeader';
import { CardTile } from './CardTile';
import { EmptyBinder } from './EmptyBinder';
import { FilterChips } from './FilterChips';
import { OwnedCount } from './OwnedCount';
import { SearchField } from './SearchField';
import { SkeletonGrid } from './SkeletonGrid';
import { COLUMNS, GRID_SIDE, tileTextHeight } from './tile';
import { useBinder, type BinderCard } from './useBinder';
import { useDebounced } from './useDebounced';
import { useSort } from './useSort';

const keyExtractor = (card: BinderCard) => card.id;

export default function CollectionScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const tileWidth = (width - GRID_SIDE * 2) / COLUMNS;
  const textHeight = tileTextHeight(fontScale);

  const { sort } = useSort();
  const [filter, setFilter] = useState<Filter>('all');
  const [text, setText] = useState('');
  const query = useDebounced(text).trim();
  const [refreshing, setRefreshing] = useState(false);

  const binder = useBinder({ q: query, filter, sort });
  const { data, isPlaceholderData, isPaused, isFetching, hasNextPage, isFetchNextPageError } = binder;
  // While a new search loads, the old cards stay. Offline it cannot load, so they would be wrong.
  const cards = data && !(isPlaceholderData && isPaused) ? data.cards : [];

  const renderItem = useCallback<ListRenderItem<BinderCard>>(
    ({ item }) => <CardTile card={item} width={tileWidth} textHeight={textHeight} />,
    [tileWidth, textHeight],
  );

  const loadMore = () => {
    // Not during another request, and not after a failure: then the footer has a Retry button.
    if (hasNextPage && !isFetching && !isPaused && !isFetchNextPageError) binder.fetchNextPage();
  };

  const pullToRefresh = async () => {
    setRefreshing(true);
    await binder.refetch();
    setRefreshing(false);
  };

  let emptyContent = <SkeletonGrid tileWidth={tileWidth} />;
  if (data && !isPlaceholderData) {
    emptyContent = <EmptyBinder query={query} filter={filter} onClearSearch={() => setText('')} />;
  } else if (binder.isError || isPaused) {
    emptyContent = (
      <StateView
        title="Your binder didn't load."
        message="Check your internet and try again."
        action={{ label: 'Retry', onPress: () => binder.refetch(), loading: isFetching }}
      />
    );
  }

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: theme.background }}>
      <Tabs.Screen options={{ headerShown: false }} />
      <FlashList
        testID="collection-grid"
        data={cards}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        numColumns={COLUMNS}
        drawDistance={600} // Tiles ready above and below the screen, for a fast scroll.
        onEndReached={loadMore}
        onEndReachedThreshold={2} // Two screens before the end.
        // An element, not a component: a new component on each render would close the keyboard.
        ListHeaderComponent={
          <BinderHeader
            count={<OwnedCount owned={data?.counts.owned} total={data?.counts.total} />}
            search={<SearchField value={text} onChangeText={setText} />}
            filters={<FilterChips selected={filter} onSelect={setFilter} />}
            notice={
              binder.isRefetchError || (refreshing && isPaused) ? (
                <ErrorPill message="Could not refresh. These are your saved cards. Pull down to try again." />
              ) : null
            }
          />
        }
        ListEmptyComponent={emptyContent}
        ListFooterComponent={
          cards.length > 0 && hasNextPage ? (
            <BinderFooter
              offline={isPaused}
              loading={isFetching}
              failed={isFetchNextPageError}
              onLoadMore={() => binder.fetchNextPage()}
            />
          ) : null
        }
        // On by default. After a new sort or search it would scroll to follow the old first card.
        maintainVisibleContentPosition={{ disabled: true }}
        refreshControl={
          <RefreshControl refreshing={refreshing && !isPaused} onRefresh={pullToRefresh} colors={[theme.primary]} />
        }
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingHorizontal: GRID_SIDE, paddingBottom: spacing.lg }}
      />
    </View>
  );
}
