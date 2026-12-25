import type { FlashListRef } from '@shopify/flash-list';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { spacing, useTheme } from '@/theme';

import type { Filter } from './binder';
import { BinderBar } from './BinderBar';
import { BinderList } from './BinderList';
import { BinderNotice } from './BinderNotice';
import { FirstCard } from './FirstCard';
import { SearchTitle } from './SearchTitle';
import { SkeletonGrid } from './SkeletonGrid';
import { GRID_SIDE, HEADER_SIDE, tileSizes } from './tile';
import type { BinderCard } from './useBinder';
import { useBinderScreen } from './useBinderScreen';
import { WordFilters } from './WordFilters';

const COVER_MS = 90; // until the layer over the grid is there

// The giant words are the filters, and the cards are in two columns below them.
export default function CollectionScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const sizes = useMemo(() => tileSizes(width, fontScale), [width, fontScale]);
  const binder = useBinderScreen();
  const { filter, sort, settled, failed, counts } = binder;
  const list = useRef<FlashListRef<BinderCard>>(null);
  const [searching, setSearching] = useState(false);
  const [compact, setCompact] = useState(false); // The bar shows the small filters.
  const scrollY = useSharedValue(0);
  const headerHeight = useSharedValue(0);

  // A layer over the grid after a new filter, so the new cards fade in. One view, and nothing in the tiles moves.
  // It starts below the header. When the server has to answer first, it has empty cards and stops touches.
  const changing = useRef(false);
  const [waiting, setWaiting] = useState(false);
  const cover = useSharedValue(0);
  const coverStyle = useAnimatedStyle(() => ({
    opacity: cover.value,
    transform: [{ translateY: Math.max(0, headerHeight.value - scrollY.value) }],
  }));

  const toTop = () => list.current?.scrollToOffset({ offset: 0, animated: false });
  const choose = (next: Filter) => {
    if (next === filter) return;
    // The new cards start at the top. After a scroll the cover is there at once, so the jump is not seen.
    const scrolled = (list.current?.getAbsoluteLastScrollOffset() ?? 0) > 0;
    if (scrolled) toTop();
    changing.current = true;
    cover.value = scrolled ? 1 : withTiming(1, { duration: COVER_MS });
    binder.setFilter(next);
  };
  useEffect(() => {
    if (!changing.current) return;
    // After a failure it still waits: a new try shows the cards of the filter before until the answer is there.
    changing.current = !settled;
    if (!settled && !failed) {
      // The empty cards are part of the cover, and the cover's animation starts here. Only the render after the
      // tap knows if the server has to answer, so the tap cannot set this. It costs one more render, and only
      // for a filter whose cards are not on the phone.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setWaiting(true);
      cover.value = withTiming(1, { duration: COVER_MS });
      return;
    }
    cover.value = withSequence(
      withTiming(1, { duration: COVER_MS }),
      withTiming(0, { duration: 220 }, (finished) => {
        if (finished) scheduleOnRN(setWaiting, false);
      }),
    );
  }, [filter, settled, failed, cover]);

  // The sort is chosen on its own sheet. The new first card is at the top.
  useEffect(toTop, [sort]);

  const openSearch = () => {
    toTop();
    setSearching(true);
  };
  const closeSearch = () => {
    binder.setText('');
    setSearching(false);
    toTop();
  };

  const header = (
    <View
      onLayout={(event) => {
        headerHeight.value = event.nativeEvent.layout.height;
      }}
      style={{ paddingHorizontal: HEADER_SIDE, paddingBottom: spacing.md }}
    >
      {searching ? (
        <SearchTitle
          text={binder.text}
          onChangeText={binder.setText}
          filter={filter}
          // Not while the user types: then the count is still of the text before.
          matching={settled && binder.text.trim() === binder.query ? counts?.matching : undefined}
        />
      ) : (
        <WordFilters selected={filter} counts={counts} shown={!compact} onSelect={choose} />
      )}
      {binder.oldCards ? <BinderNotice offline={binder.offline} /> : null}
    </View>
  );

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: theme.background }}>
      <BinderBar
        filter={filter}
        counts={counts}
        onSelect={choose}
        compact={compact}
        onCompact={setCompact}
        searching={searching}
        onOpenSearch={openSearch}
        onCloseSearch={closeSearch}
        scrollY={scrollY}
        wordsEnd={headerHeight}
      />
      <View style={{ flex: 1, overflow: 'hidden' }}>
        <BinderList
          ref={list}
          binder={binder}
          sizes={sizes}
          scrollY={scrollY}
          header={header}
          noCards={<FirstCard sizes={sizes} />}
        />
        <Animated.View
          pointerEvents={waiting ? 'auto' : 'none'}
          style={[
            StyleSheet.absoluteFill,
            { paddingHorizontal: GRID_SIDE, backgroundColor: theme.background },
            coverStyle,
          ]}
        >
          {waiting ? <SkeletonGrid sizes={sizes} /> : null}
        </Animated.View>
      </View>
    </View>
  );
}
