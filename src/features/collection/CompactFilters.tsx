import { Pressable, useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { MIN_TOUCH, spacing } from '@/theme';
import { GIANT_LINE, GIANT_SPACING, giantWidth } from '@/utils/giantText';

import { FILTERS, ownedCountLabel, type Counts, type Filter } from './binder';
import { GRID_SIDE, HEADER_SIDE } from './tile';

const LARGEST = 22;
const GAP = 8; // on both sides of a word, for the finger
const BUTTONS = 2; // sort and search, on the right
// A solid circle looks closer to the edge of the screen than a word with the same margin, so it gets more.
export const SEARCH_INSET = spacing.sm;

type Props = {
  selected: Filter;
  counts?: Counts;
  shown: boolean;
  onSelect: (filter: Filter) => void;
};

// The three giant words on one line. They get smaller to fit, so they do not follow the font size of the phone.
export function CompactFilters({ selected, counts, shown, onSelect }: Props) {
  const { width } = useWindowDimensions();
  const room = width - (GRID_SIDE + HEADER_SIDE) * 2 - MIN_TOUCH * BUTTONS - SEARCH_INSET + GAP;
  // "all" is narrower than a finger, so it gets the smallest touch size and the other two share the rest.
  const letters = giantWidth('owned') + giantWidth('missing');
  const size = Math.min(LARGEST, ((room - MIN_TOUCH - GAP * 4) / letters) * 0.96);

  return (
    <View accessibilityRole="radiogroup" style={{ flex: 1, flexDirection: 'row', marginLeft: -GAP }}>
      {FILTERS.map(({ key, label }) => (
        <Pressable
          key={key}
          testID={`compact-filter-${key}`}
          onPress={() => onSelect(key)}
          accessibilityRole="radio"
          accessibilityLabel={`${label} cards`}
          accessibilityState={{ checked: key === selected }}
          style={{ minWidth: MIN_TOUCH, height: MIN_TOUCH, justifyContent: 'center', paddingHorizontal: GAP }}
        >
          <AppText
            // While this row is shown, the giant count does not have the ID.
            testID={shown && key === 'owned' ? 'collection-owned-count' : undefined}
            accessibilityLabel={key === 'owned' ? ownedCountLabel(counts) : undefined}
            color={key === selected ? 'textPrimary' : 'textFaded'}
            weight="extraBold"
            allowFontScaling={false}
            numberOfLines={1}
            style={{
              fontSize: size,
              lineHeight: GIANT_LINE * size,
              letterSpacing: GIANT_SPACING * size,
            }}
          >
            {label.toLowerCase()}
          </AppText>
        </Pressable>
      ))}
    </View>
  );
}
