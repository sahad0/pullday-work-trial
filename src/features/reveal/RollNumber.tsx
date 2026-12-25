import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { GIANT_SPACING, giantWidth } from '@/utils/giantText';

import { spring, STREAK, tween } from './timing';

const LINE = 1.2;

type Props = { from: string; to: string; size: number; onLanded: () => void }; // onLanded is a worklet

// The giant number of the streak. The digits that change roll up in a box that hides the rest.
export function RollNumber({ from, to, size, onLanded }: Props) {
  const digits = [...to];
  const old = [...from.padStart(digits.length)];
  const first = digits.findIndex((digit, index) => digit !== old[index]);

  return (
    <View style={{ flexDirection: 'row' }}>
      {digits.map((digit, index) => (
        <Digit
          key={index}
          from={old[index]}
          to={digit}
          size={size}
          isTight={digits.length > 2}
          isLast={index === digits.length - 1}
          onLanded={index === first ? onLanded : undefined}
        />
      ))}
    </View>
  );
}

type DigitProps = {
  from: string;
  to: string;
  size: number;
  isTight: boolean; // From 100 on the digits stand as close as in the other giant words.
  isLast: boolean;
  onLanded?: () => void;
};

function Digit({ from, to, size, isTight, isLast, onLanded }: DigitProps) {
  const still = useReducedMotion();
  const changes = from !== to;
  const roll = useSharedValue(changes ? 0 : 1);
  const line = LINE * size;

  useEffect(() => {
    if (changes) roll.value = still ? tween(STREAK.crossFade) : spring(STREAK.roll, 0.75);
  }, [changes, roll, still]);
  useAnimatedReaction(
    () => roll.value >= 1,
    (there, before) => {
      if (there && before === false) onLanded?.();
    },
  );

  const oldStyle = useAnimatedStyle(() => ({
    opacity: still ? 1 - roll.value : 1,
    transform: [{ translateY: still ? 0 : -line * roll.value }],
  }));
  const newStyle = useAnimatedStyle(() => ({
    opacity: still ? roll.value : 1,
    transform: [{ translateY: still ? -line : -line * roll.value }],
  }));
  // As wide as the wider digit. Only a new "1" is so narrow that it would leave a hole before the next
  // digit, as in "11 0". So its box gets narrower while it rolls.
  const narrows = to === '1' && changes && from !== ' ' && !isLast;
  const widths = [from, to].map((digit) => (giantWidth(digit) - GIANT_SPACING) * size);
  const boxStyle = useAnimatedStyle(() =>
    narrows ? { width: interpolate(roll.value, [0, 1], widths, 'clamp') } : {},
  );
  const inner = narrows && { width: size };
  const text = { fontSize: size, lineHeight: line, letterSpacing: GIANT_SPACING * size };

  return (
    <Animated.View
      style={[
        { height: line, overflow: 'hidden', marginRight: isTight ? GIANT_SPACING * size : 0 },
        boxStyle,
      ]}
    >
      <Animated.View style={[inner, oldStyle]}>
        <AppText weight="extraBold" allowFontScaling={false} style={text}>
          {changes ? from : ' '}
        </AppText>
      </Animated.View>
      <Animated.View style={[inner, newStyle]}>
        <AppText weight="extraBold" allowFontScaling={false} style={text}>
          {to}
        </AppText>
      </Animated.View>
    </Animated.View>
  );
}
