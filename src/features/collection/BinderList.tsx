import { FlashList, type FlashListRef, type ListRenderItem } from '@shopify/flash-list';
import { useCallback, type ReactElement, type ReactNode, type Ref } from 'react';
import { RefreshControl, type ScrollViewProps } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { StateView } from '@/components/StateView';
import { spacing, useTheme } from '@/theme';

import { BinderFooter } from './BinderFooter';
import { CardTile } from './CardTile';
import { EmptyBinder } from './EmptyBinder';
import { SkeletonGrid } from './SkeletonGrid';
import { ListScroll } from './ListScroll';
import { GRID_SIDE, type TileSizes } from './tile';
import type { BinderCard } from './useBinder';
import type { BinderScreen } from './useBinderScreen';

const keyExtractor = (card: BinderCard) => card.id;

type Props = {
  binder: BinderScreen;
  sizes: TileSizes; // The same object between renders.
  scrollY: SharedValue<number>; // how far the list is scrolled, kept up to date on the UI thread
  header: ReactElement;
  noCards: ReactNode; // for a user without a card
  ref?: Ref<FlashListRef<BinderCard>>;
};

// The grid of cards, and what is there instead of it.
export function BinderList({ binder, sizes, scrollY, header, noCards, ref }: Props) {
  const theme = useTheme();
  const { cards, query, filter } = binder;

  const renderItem = useCallback<ListRenderItem<BinderCard>>(
    ({ item, index }) => (
      <CardTile card={item} sizes={sizes} tilt={sizes.tilts[index % sizes.tilts.length]} />
    ),
    [sizes],
  );

  const renderScroll = useCallback(
    (props: ScrollViewProps) => <ListScroll {...props} scrollY={scrollY} />,
    [scrollY],
  );

  let emptyContent = <SkeletonGrid sizes={sizes} />;
  if (binder.settled) {
    emptyContent = (
      <EmptyBinder
        query={query}
        filter={filter}
        onClearSearch={() => binder.setText('')}
        noCards={noCards}
      />
    );
  } else if (binder.offline) {
    emptyContent = (
      <StateView
        title="You're offline."
        message={
          query
            ? "Search needs the internet. Your results come when you're back online."
            : "These cards are not saved on this phone. They come when you're back online."
        }
        action={
          binder.paused
            ? undefined
            : { label: 'Retry', onPress: binder.retry, loading: binder.loading }
        }
      />
    );
  } else if (binder.failed) {
    emptyContent = (
      <StateView
        title="Your binder didn't load."
        message="Something went wrong. Try again."
        action={{ label: 'Retry', onPress: binder.retry, loading: binder.loading }}
      />
    );
  }

  return (
    <FlashList
      ref={ref}
      renderScrollComponent={renderScroll}
      testID="collection-grid"
      data={cards}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      numColumns={sizes.columns}
      drawDistance={600} // Tiles ready above and below the screen, for a fast scroll.
      onEndReached={binder.loadMore}
      onEndReachedThreshold={5} // Five screens before the end, so a hard fling does not reach it.
      // An element, not a component: a new component on each render would close the keyboard.
      ListHeaderComponent={header}
      ListEmptyComponent={emptyContent}
      ListFooterComponent={
        binder.hasMore ? (
          <BinderFooter
            paused={binder.paused}
            loading={binder.loading}
            failed={binder.moreFailed}
            onLoadMore={binder.showMore}
          />
        ) : null
      }
      // On by default. After a new sort or search it would scroll to follow the old first card.
      maintainVisibleContentPosition={{ disabled: true }}
      refreshControl={
        <RefreshControl
          refreshing={binder.refreshing}
          onRefresh={binder.pullToRefresh}
          colors={[theme.primary]}
        />
      }
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingHorizontal: GRID_SIDE, paddingBottom: spacing.lg }}
    />
  );
}
