import { Pressable, useWindowDimensions, View, type AccessibilityActionEvent } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  type SharedValue,
} from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { typography } from '@/theme';

import { useWheel } from './useWheel';

const TEXT = 'hero';

type Props = {
  label: string;
  spokenValue: string;
  rows: string[];
  index: number;
  onChange: (index: number) => void;
  testID?: string;
};

// A column of giant rows. The one in the middle is chosen. Scroll it, or tap a row above or below.
export function Wheel({ label, spokenValue, rows, index, onChange, testID }: Props) {
  const { fontScale } = useWindowDimensions();
  const { lineHeight, maxScale } = typography[TEXT];
  // Whole numbers, so the wheel stops exactly on a row.
  const rowHeight = Math.ceil(lineHeight * Math.min(fontScale, maxScale));
  const { ref, position, start, onScroll } = useWheel({
    index,
    count: rows.length,
    rowHeight,
    onChange,
  });

  const handleAction = ({ nativeEvent }: AccessibilityActionEvent) => {
    const next = index + (nativeEvent.actionName === 'increment' ? 1 : -1);
    if (next >= 0 && next < rows.length) onChange(next);
  };

  return (
    // For the screen reader the wheel is one thing with a value, not a list of rows.
    <View
      testID={testID}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: spokenValue }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={handleAction}
      style={{ flex: 1, height: rowHeight * 3 }}
    >
      <Animated.ScrollView
        ref={ref}
        onScroll={onScroll}
        scrollEventThrottle={16}
        snapToInterval={rowHeight}
        decelerationRate="fast"
        contentOffset={start}
        nestedScrollEnabled // Android: the sheet scrolls too.
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
        importantForAccessibility="no-hide-descendants"
        // Room for one row, so the first and the last can stand in the middle.
        contentContainerStyle={{ paddingVertical: rowHeight }}
      >
        {rows.map((text, row) => (
          <Pressable key={text} onPress={() => onChange(row)} style={{ height: rowHeight }}>
            <Row text={text} row={row} position={position} />
          </Pressable>
        ))}
      </Animated.ScrollView>
    </View>
  );
}

// Big and dark in the middle, small and faded next to it.
function Row({
  text,
  row,
  position,
}: {
  text: string;
  row: number;
  position: SharedValue<number>;
}) {
  const reducedMotion = useReducedMotion();
  const animatedStyle = useAnimatedStyle(() => {
    const distance = Math.abs(position.value - row);
    return {
      opacity: interpolate(distance, [0, 1], [1, 0.25], Extrapolation.CLAMP),
      transform: [
        { scale: reducedMotion ? 1 : interpolate(distance, [0, 1], [1, 0.6], Extrapolation.CLAMP) },
      ],
    };
  });

  return (
    <Animated.View style={animatedStyle}>
      <AppText variant={TEXT} align="center" numberOfLines={1}>
        {text}
      </AppText>
    </Animated.View>
  );
}
