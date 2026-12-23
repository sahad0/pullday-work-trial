import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, type SharedValue } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import type { WeekDay } from '@/features/daily/week';
import { radius, spacing, useTheme } from '@/theme';
import { weekdayLetter } from '@/utils/day';
import { scale } from '@/utils/scale';

const SIZE = scale(30);

// The last 7 days. Today is the last one, and its dot is filled by `today`.
// A missed day is only an empty circle: this is a celebration.
export function WeekRow({ week, today }: { week: WeekDay[]; today: SharedValue<number> }) {
  const theme = useTheme();
  const still = useReducedMotion();
  const fillStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, today.value),
    transform: [{ scale: still ? 1 : 0.6 + 0.4 * today.value }],
  }));

  return (
    <View style={{ flexDirection: 'row', gap: spacing.md }}>
      {week.map(({ day, status }, index) => (
        <View key={day} style={{ alignItems: 'center', gap: spacing.xs }}>
          <AppText variant="label" color="primarySoft" maxFontSizeMultiplier={1.3}>
            {weekdayLetter(day)}
          </AppText>
          <View
            style={{ width: SIZE, height: SIZE, borderRadius: radius.full, borderWidth: 2, borderColor: theme.violet }}
          >
            {status === 'done' ? (
              <Animated.View
                style={[
                  {
                    position: 'absolute',
                    // Over the border too.
                    top: -2,
                    left: -2,
                    width: SIZE,
                    height: SIZE,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: radius.full,
                    backgroundColor: theme.accent,
                  },
                  index === week.length - 1 ? fillStyle : null,
                ]}
              >
                <Icon name="check" size={18} strokeWidth={3} color="onAccent" />
              </Animated.View>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}
