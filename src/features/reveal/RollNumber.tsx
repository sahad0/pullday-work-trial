import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { GIANT_SPACING } from '@/utils/giantText';

import { spring, STREAK, tween } from './timing';

const LINE = 1.2;

type Props = { from: number; to: number; size: number; onLanded: () => void }; // onLanded is a worklet

// The giant number of the streak. The digits that change roll up in a box that hides the rest.
export function RollNumber({ from, to, size, onLanded }: Props) {
  const digits = [...String(to)];
  const old = [...String(from).padStart(digits.length)];
  const first = digits.findIndex((digit, index) => digit !== old[index]);

  return (
    <View style={{ flexDirection: 'row' }}>
      {digits.map((digit, index) => (
        <Digit key={index} from={old[index]} to={digit} size={size} onLanded={index === first ? onLanded : undefined} />
      ))}
    </View>
  );
}

function Digit({ from, to, size, onLanded }: { from: string; to: string; size: number; onLanded?: () => void }) {
  const still = useReducedMotion();
  const changes = from !== to;
  const roll = useSharedValue(changes ? 0 : 1);
  const line = LINE * size;

  useEffect(() => {
    if (changes) roll.value = still ? tween(STREAK.crossFade) : spring(STREAK.roll, 0.75);
  }, []);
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
  const text = { fontSize: size, lineHeight: line, letterSpacing: GIANT_SPACING * size };

  return (
    <View style={{ height: line, overflow: 'hidden' }}>
      <Animated.View style={oldStyle}>
        <AppText weight="extraBold" allowFontScaling={false} style={text}>
          {changes ? from : ' '}
        </AppText>
      </Animated.View>
      <Animated.View style={newStyle}>
        <AppText weight="extraBold" allowFontScaling={false} style={text}>
          {to}
        </AppText>
      </Animated.View>
    </View>
  );
}
