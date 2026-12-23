import { useEffect, type ComponentProps } from 'react';
import { View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { Sparkle } from '@/components/Shapes';
import { radius, spacing, typography, useTheme } from '@/theme';
import { scale } from '@/utils/scale';

import { spring, STREAK, tween } from './timing';

const { fontSize, lineHeight } = typography.numeral;
const STAGGER_MS = 60;
// A number only gets longer with a new 1 in front (9 to 10). This is half the width of that 1.
const HALF_ONE = fontSize * 0.23;

type Props = {
  from: number;
  to: number;
  plusOneStyle: ComponentProps<typeof Animated.View>['style'];
  sparks: SharedValue<number>;
  onLanded: () => void; // a worklet
};

// An odometer. Only the digits that change roll, the right one first.
export function RollingNumber({ from, to, plusOneStyle, sparks, onLanded }: Props) {
  const theme = useTheme();
  const grows = String(to).length > String(from).length;
  const newDigits = [...String(to)];
  const oldDigits = [...String(from).padStart(newDigits.length)];
  const firstChange = newDigits.findIndex((digit, index) => digit !== oldDigits[index]);

  // Keeps a number that gets longer in the middle.
  const shift = useSharedValue(grows ? -HALF_ONE : 0);
  useEffect(() => {
    if (grows) shift.value = tween(STREAK.roll, 0);
  }, []);
  const rowStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shift.value }] }));

  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      {SPARKS.map((spot, index) => (
        <Spark key={index} spot={spot} sparks={sparks} />
      ))}
      <Animated.View style={[{ flexDirection: 'row' }, rowStyle]}>
        {newDigits.map((digit, index) => (
          <Digit
            key={index}
            from={oldDigits[index]}
            to={digit}
            delay={(newDigits.length - 1 - index) * STAGGER_MS}
            onLanded={index === firstChange ? onLanded : undefined}
          />
        ))}
      </Animated.View>
      <Animated.View
        style={[
          {
            position: 'absolute',
            paddingHorizontal: spacing.md,
            borderRadius: radius.full,
            backgroundColor: theme.accent,
          },
          plusOneStyle,
        ]}
      >
        <AppText variant="heading" weight="extraBold" color="onAccent" maxFontSizeMultiplier={1.2}>
          +1
        </AppText>
      </Animated.View>
    </View>
  );
}

type DigitProps = { from: string; to: string; delay: number; onLanded?: () => void };

// The new digit waits under the old one, and both move up in a box that hides the rest. The box is as
// wide as the widest of the two, so nothing beside it moves. The digits are large already, so they do not
// grow with the font size of the phone.
function Digit({ from, to, delay, onLanded }: DigitProps) {
  const still = useReducedMotion();
  const changes = from !== to;
  const roll = useSharedValue(changes ? 0 : 1);

  useEffect(() => {
    if (!changes) return;
    const step = { at: STREAK.roll.at + delay, duration: STREAK.roll.duration };
    roll.value = still ? tween(STREAK.crossFade) : spring(step, 0.6);
  }, []);

  useAnimatedReaction(
    () => roll.value >= 1,
    (there, before) => {
      if (there && before === false) onLanded?.();
    },
  );

  const oldStyle = useAnimatedStyle(() => ({
    opacity: still ? 1 - roll.value : 1,
    transform: [{ translateY: still ? 0 : -lineHeight * roll.value }],
  }));
  const newStyle = useAnimatedStyle(() => ({
    opacity: still ? roll.value : 1,
    transform: [{ translateY: still ? -lineHeight : -lineHeight * roll.value }],
  }));

  return (
    <View style={{ height: lineHeight, alignItems: 'center', overflow: 'hidden' }}>
      <Animated.View style={oldStyle}>
        <AppText variant="numeral" color="textOnPrimary" maxFontSizeMultiplier={1}>
          {changes ? from : ' '}
        </AppText>
      </Animated.View>
      <Animated.View style={newStyle}>
        <AppText variant="numeral" color="textOnPrimary" maxFontSizeMultiplier={1}>
          {to}
        </AppText>
      </Animated.View>
    </View>
  );
}

// Where the sparkles end, from the middle of the number. Scaled here, because the styles below run on
// the UI thread.
const SPARKS = [
  { x: -96, y: -30, size: 20 },
  { x: -112, y: 22, size: 13 },
  { x: -66, y: 48, size: 15 },
  { x: 94, y: -36, size: 15 },
  { x: 114, y: 12, size: 20 },
  { x: 70, y: 50, size: 13 },
].map(({ x, y, size }) => ({ x: scale(x), y: scale(y), size: scale(size) }));

function Spark({ spot, sparks }: { spot: (typeof SPARKS)[number]; sparks: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(sparks.value, [0, 0.15, 0.5, 1], [0, 1, 1, 0]),
    transform: [
      { translateX: spot.x * (0.5 + 0.5 * sparks.value) },
      { translateY: spot.y * (0.5 + 0.5 * sparks.value) },
      { scale: interpolate(sparks.value, [0, 0.3, 1], [0.4, 1, 0.6]) },
    ],
  }));

  return (
    <Animated.View style={[{ position: 'absolute' }, style]}>
      <Sparkle width={spot.size} color="accent" />
    </Animated.View>
  );
}
