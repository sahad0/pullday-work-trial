import { Pressable, useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { MIN_TOUCH } from '@/theme';
import { GIANT_LINE, GIANT_SPACING } from '@/utils/giantText';

import { FILTERS, ownedCountLabel, type Counts, type Filter } from './binder';
import { compactSize, GAP } from './compactLayout';

type Props = {
  selected: Filter;
  counts?: Counts;
  shown: boolean;
  onSelect: (filter: Filter) => void;
};

// The three giant words on one line. They get smaller to fit, so they do not follow the font size of the phone.
export function CompactFilters({ selected, counts, shown, onSelect }: Props) {
  const { width } = useWindowDimensions();
  const size = compactSize(width);

  return (
    <View
      accessibilityRole="radiogroup"
      style={{ flex: 1, flexDirection: 'row', marginLeft: -GAP }}
    >
      {FILTERS.map(({ key, label }) => (
        <Pressable
          key={key}
          testID={`compact-filter-${key}`}
          onPress={() => onSelect(key)}
          accessibilityRole="radio"
          accessibilityLabel={`${label} cards`}
          accessibilityState={{ checked: key === selected }}
          style={{
            minWidth: MIN_TOUCH,
            height: MIN_TOUCH,
            justifyContent: 'center',
            paddingHorizontal: GAP,
          }}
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
