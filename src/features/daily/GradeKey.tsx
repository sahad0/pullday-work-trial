import { Pressable, StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { LINE } from '@/components/CardBack';
import { RARITIES, useTheme } from '@/theme';

import { KEY, lookOf } from './keyLook';
import { KeyLabel } from './KeyLabel';
import { MissedKey } from './MissedKey';
import type { Grade } from './rarity';
import { ShownAtRest } from './ShownAtRest';
import { strengthOf } from './swipeRules';
import type { Result } from './useChallenge';
import { useKeyOpacity } from './useKeyOpacity';
import type { SwipeCardState } from './useSwipeCard';

const PALE = 0.35;

type Props = {
  grade: Grade;
  x: number;
  disabled: boolean;
  answered: number;
  result: Result | null;
  atRest: SharedValue<number>;
  swipe: SwipeCardState;
};

// A thick key. The one the card goes to lifts up, and the other two get pale. It also works while the
// last result is shown, like a swipe does. Only while a card is flying away a press does nothing.
// After a guess the true key is up. It has a tick only for a right guess: after a wrong one its arrow shows the
// way it should have been.
export function GradeKey({
  grade: { rarity, arrow },
  x: left,
  disabled,
  answered,
  result,
  atRest,
  swipe,
}: Props) {
  const theme = useTheme();
  const { wayX: x, wayY: y, index, grade } = swipe;
  const { face, edge, line, text, label } = RARITIES[rarity];
  const look = lookOf(rarity, result);
  const isUp = look === 'win' || look === 'answer';
  const { opacity } = useKeyOpacity({
    rarity,
    x,
    y,
    index,
    answered,
    hasResult: result !== null,
    resting: look === 'pale' ? PALE : 1,
    faded: PALE,
  });
  const pressed = useSharedValue(0);
  const pressTo = (value: number) => {
    pressed.value = withTiming(value, { duration: 80 });
  };

  const fadeStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  // A wrong guess has no thick key: the flat one is there instead, until the next card moves.
  const thickStyle = useAnimatedStyle(() => ({
    opacity: look === 'missed' ? 1 - atRest.value : 1,
  }));
  // On its own, so a swipe only moves the keys whose number changes, and not all three in every frame.
  const lifted = useDerivedValue(() =>
    Math.max(strengthOf(rarity, x.value, y.value), isUp ? atRest.value : 0),
  );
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
      style={{
        position: 'absolute',
        left,
        top: 0,
        width: KEY.width,
        height: KEY.height + KEY.edge,
      }}
    >
      <Animated.View needsOffscreenAlphaCompositing style={[styles.key, fadeStyle]}>
        <Animated.View
          style={[
            {
              height: KEY.height,
              top: KEY.edge,
              borderRadius: KEY.radius,
              backgroundColor: theme[edge],
            },
            thickStyle,
          ]}
        />
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.face,
            {
              top: KEY.lift,
              height: KEY.height,
              borderWidth: LINE * KEY.width,
              borderColor: theme[line],
              backgroundColor: theme[face],
            },
            faceStyle,
            thickStyle,
          ]}
        >
          <KeyLabel icon={arrow} label={label} color={text} />
          {/* Over the arrow, in the same colours. */}
          {look === 'win' ? (
            <ShownAtRest
              atRest={atRest}
              style={[StyleSheet.absoluteFill, styles.face, { backgroundColor: theme[face] }]}
            >
              <KeyLabel icon="check" big label={label} color={text} />
            </ShownAtRest>
          ) : null}
        </Animated.View>
        {look === 'missed' ? <MissedKey label={label} atRest={atRest} /> : null}
      </Animated.View>
    </Pressable>
  );
}

// As one layer it is cut off at its own edges, so it has room for the lift and for the dark side.
const styles = StyleSheet.create({
  key: { marginTop: -KEY.lift, paddingTop: KEY.lift, height: KEY.lift + KEY.height + KEY.edge },
  face: { alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: KEY.radius },
});
