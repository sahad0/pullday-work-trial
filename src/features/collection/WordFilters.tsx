import { useEffect, useRef } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { MiniCard } from '@/components/MiniCard';
import { cardColors, EASE_OUT, EMPTY_CARD, FADED, type CardSkin } from '@/theme';
import { formatCount } from '@/utils/format';
import { GIANT_LINE, GIANT_SPACING } from '@/utils/giantText';
import { DESIGN_WIDTH } from '@/utils/scale';

import { FILTERS, ownedCountLabel, type Counts, type Filter } from './binder';

const CARDS: Record<Filter, Omit<CardSkin, 'back'>> = {
  all: { face: 'primary', edge: 'primaryEdge', line: 'primary', text: 'textOnPrimary' },
  owned: cardColors('holo', true),
  missing: EMPTY_CARD,
};
const ROW = 66; // the height of a word, on the design
const SPRING = { duration: 420, dampingRatio: 0.65 };

type Props = {
  selected: Filter;
  counts?: Counts; // undefined until the server answers
  shown: boolean; // false: scrolled away, and the small filters have the test ID
  onSelect: (filter: Filter) => void;
};

// Three giant words. A small card stands before the chosen one, and jumps to another word.
export function WordFilters({ selected, counts, shown, onSelect }: Props) {
  const unit = useWindowDimensions().width / DESIGN_WIDTH;
  const row = ROW * unit;
  const index = FILTERS.findIndex(({ key }) => key === selected);
  const place = useSharedValue(index);
  const hop = useSharedValue(0);
  const lastIndex = useRef(index); // `place` itself can still have its old value after two quick taps.

  useEffect(() => {
    if (lastIndex.current === index) return;
    lastIndex.current = index;
    place.value = withSpring(index, SPRING);
    hop.value = withSequence(
      withTiming(1, { duration: 140, easing: EASE_OUT }),
      withSpring(0, SPRING),
    );
  }, [index, place, hop]);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: place.value * row },
      { translateX: -8 * hop.value },
      { rotate: `${-14 * hop.value}deg` },
    ],
  }));
  const numbers = counts && {
    all: counts.total,
    owned: counts.owned,
    missing: counts.total - counts.owned,
  };

  return (
    <View accessibilityRole="radiogroup" style={{ marginTop: 4 * unit }}>
      <Animated.View style={[{ position: 'absolute', left: unit, top: 4 * unit }, cardStyle]}>
        <MiniCard width={34 * unit} colors={CARDS[selected]} />
      </Animated.View>
      {FILTERS.map(({ key, label }) => (
        <Word
          key={key}
          name={key}
          label={label}
          count={numbers?.[key]}
          countTestID={shown && key === 'owned' ? 'collection-owned-count' : undefined}
          countLabel={key === 'owned' ? ownedCountLabel(counts) : undefined}
          unit={unit}
          active={key === selected}
          onPress={() => onSelect(key)}
        />
      ))}
    </View>
  );
}

type WordProps = {
  name: Filter;
  label: string;
  count?: number;
  countTestID?: string;
  countLabel?: string;
  unit: number;
  active: boolean;
  onPress: () => void;
};

function Word({ name, label, count, countTestID, countLabel, unit, active, onPress }: WordProps) {
  const row = ROW * unit;
  const size = 54 * unit;
  const line = GIANT_LINE * size; // Higher than the row, or the tail of the "g" is cut off.
  const on = useSharedValue(active ? 1 : 0);

  useEffect(() => {
    on.value = withSpring(active ? 1 : 0, SPRING);
  }, [active, on]);

  const wordStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, FADED + (1 - FADED) * on.value),
    transform: [{ translateX: 52 * unit * on.value }],
  }));

  return (
    <Pressable
      testID={`filter-${name}`}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={count === undefined ? `${label} cards` : `${label} cards, ${count}`}
      accessibilityState={{ checked: active }}
      style={{
        height: row,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <Animated.View style={wordStyle}>
        {/* Already very large, so it does not grow with the font size of the phone. */}
        <AppText
          weight="extraBold"
          allowFontScaling={false}
          style={{
            fontSize: size,
            lineHeight: line,
            marginVertical: (row - line) / 2,
            letterSpacing: GIANT_SPACING * size,
          }}
        >
          {label.toLowerCase()}
        </AppText>
      </Animated.View>
      <AppText
        testID={countTestID}
        accessibilityLabel={countLabel}
        weight="extraBold"
        color={active ? 'primary' : 'textSecondary'}
        maxFontSizeMultiplier={1.15}
        style={{ fontSize: 24 * unit, lineHeight: 32 * unit }}
      >
        {count === undefined ? '–' : formatCount(count)}
      </AppText>
    </Pressable>
  );
}
