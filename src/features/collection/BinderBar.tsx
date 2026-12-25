import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '@/components/Icon';
import { ICON_SPACE, IconButton } from '@/components/IconButton';
import { Logo } from '@/components/Logo';
import { PressableScale } from '@/components/PressableScale';
import { SettingsButton } from '@/features/settings/SettingsButton';
import { MIN_TOUCH, radius, useTheme } from '@/theme';

import type { Counts, Filter } from './binder';
import { CompactFilters } from './CompactFilters';
import { SEARCH_INSET } from './compactLayout';
import { openSort } from './openSort';
import { GRID_SIDE, HEADER_SIDE } from './tile';
import { useSort } from './useSort';

const FADE_MS = 120;

type Props = {
  filter: Filter;
  counts?: Counts;
  onSelect: (filter: Filter) => void;
  compact: boolean; // the small filters are shown
  onCompact: (compact: boolean) => void;
  searching: boolean;
  onOpenSearch: () => void;
  onCloseSearch: () => void;
  scrollY: SharedValue<number>;
  wordsEnd: SharedValue<number>; // how far to scroll until the giant words are gone
};

// The one row that stays above the grid, so nothing of it covers a card. It shows the logo, and the small
// filters when the giant ones are not on the screen: after scrolling, and during a search.
export function BinderBar({
  filter,
  counts,
  onSelect,
  compact,
  onCompact,
  searching,
  onOpenSearch,
  onCloseSearch,
  scrollY,
  wordsEnd,
}: Props) {
  const theme = useTheme();
  const shown = useSharedValue(0); // the small filters

  // Runs on the UI thread. React only hears it when the row changes, not on every frame.
  useAnimatedReaction(
    () => searching || (wordsEnd.value > 0 && scrollY.value >= wordsEnd.value),
    (now, before) => {
      if (now === before) return;
      shown.value = withTiming(now ? 1 : 0, { duration: FADE_MS });
      scheduleOnRN(onCompact, now);
    },
  );
  const filtersStyle = useAnimatedStyle(() => ({ opacity: shown.value }));

  return (
    <View style={{ height: MIN_TOUCH }}>
      <View
        style={styles.row}
        importantForAccessibility={compact ? 'no-hide-descendants' : 'auto'}
        accessibilityElementsHidden={compact}
      >
        <View style={{ flex: 1 }}>
          <Logo maxScale={1.05} />
        </View>
        <SearchButton onPress={onOpenSearch} />
        <SortButton />
        <SettingsButton />
      </View>
      <Animated.View
        pointerEvents={compact ? 'auto' : 'none'}
        importantForAccessibility={compact ? 'auto' : 'no-hide-descendants'}
        accessibilityElementsHidden={!compact}
        style={[
          StyleSheet.absoluteFill,
          styles.row,
          { backgroundColor: theme.background },
          filtersStyle,
        ]}
      >
        <CompactFilters selected={filter} counts={counts} shown={compact} onSelect={onSelect} />
        <SortButton />
        {searching ? (
          <View style={{ marginRight: -ICON_SPACE }}>
            <IconButton icon="close" accessibilityLabel="Close search" onPress={onCloseSearch} />
          </View>
        ) : (
          <View style={{ marginRight: SEARCH_INSET }}>
            <SearchButton testID="binder-search-open-compact" onPress={onOpenSearch} />
          </View>
        )}
      </Animated.View>
    </View>
  );
}

function SortButton() {
  const { sort } = useSort();
  return (
    <IconButton
      testID="binder-sort"
      icon="sort"
      accessibilityLabel={`Sort. Now by ${sort.label}`}
      onPress={openSort}
    />
  );
}

function SearchButton({
  onPress,
  testID = 'binder-search-open',
}: {
  onPress: () => void;
  testID?: string;
}) {
  const theme = useTheme();

  return (
    <PressableScale
      testID={testID}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Search cards"
      style={(pressed) => ({
        width: MIN_TOUCH,
        height: MIN_TOUCH,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.full,
        backgroundColor: pressed ? theme.primaryEdge : theme.primary,
      })}
    >
      <Icon name="search" strokeWidth={2.8} color="textOnPrimary" />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: GRID_SIDE + HEADER_SIDE },
});
