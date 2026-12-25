import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { LINE } from '@/components/CardBack';
import { Icon } from '@/components/Icon';
import { RARITIES, useTheme } from '@/theme';

import type { Grade } from './rarity';
import { strengthOf, strongest } from './swipeRules';
import type { Result } from './useChallenge';
import { useKeyOpacity } from './useKeyOpacity';
import type { SwipeCardState } from './useSwipeCard';

const KEY = { width: 117, height: 92, radius: 20, edge: 7, lift: 10, push: 5 };
const PALE = 0.35;

type Props = { grade: Grade; x: number; disabled: boolean; result: Result | null; swipe: SwipeCardState };

// A thick key. The one the card goes to lifts up, and the other two get pale. It also works while the
// last result is shown, like a swipe does. Only while a card is flying away a press does nothing.
export function GradeKey({ grade: { rarity, arrow }, x: left, disabled, result, swipe }: Props) {
  const theme = useTheme();
  const { wayX: x, wayY: y, grade } = swipe;
  const { face, edge, line, text, label } = RARITIES[rarity];
  const isAnswer = result?.card.rarity === rarity;
  const isWrong = result?.guess === rarity && !isAnswer;
  const { opacity } = useKeyOpacity({ rarity, x, y, resting: !result || isAnswer || isWrong ? 1 : PALE, faded: PALE });
  const pressed = useSharedValue(0);
  const pressTo = (value: number) => {
    pressed.value = withTiming(value, { duration: 80 });
  };

  const fadeStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  // On its own, so a swipe only moves the keys whose number changes, and not all three in every frame.
  const lifted = useDerivedValue(() => {
    const most = strongest(x.value, y.value);
    return Math.max(strengthOf(rarity, x.value, y.value), isAnswer ? 1 - most : 0);
  });
  const faceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: KEY.push * pressed.value - KEY.lift * lifted.value }],
  }));

  return (
    <Pressable
      testID={`grade-${rarity}`}
      onPress={() => grade(rarity)}
      onPressIn={() => pressTo(1)}
      onPressOut={() => pressTo(0)}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`Grade as ${label}`}
      accessibilityState={{ disabled }}
      style={{ position: 'absolute', left, top: 0, width: KEY.width, height: KEY.height + KEY.edge }}
    >
      <Animated.View needsOffscreenAlphaCompositing style={[styles.key, fadeStyle]}>
        <View style={{ height: KEY.height, top: KEY.edge, borderRadius: KEY.radius, backgroundColor: theme[edge] }} />
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { top: KEY.lift, height: KEY.height, alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: KEY.radius, borderWidth: LINE * KEY.width, borderColor: theme[line], backgroundColor: theme[face] },
            faceStyle,
          ]}
        >
          <Icon name={isAnswer ? 'check' : isWrong ? 'close' : arrow} size={30} strokeWidth={3.2} color={text} />
          {/* Three words share one row, so they grow little. */}
          <AppText weight="extraBold" color={text} maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ fontSize: 19, lineHeight: 27, letterSpacing: -0.3 }}>
            {label}
          </AppText>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

// As one layer it is cut off at its own edges, so it has room for the lift and for the dark side.
const styles = StyleSheet.create({
  key: { marginTop: -KEY.lift, paddingTop: KEY.lift, height: KEY.lift + KEY.height + KEY.edge },
});
