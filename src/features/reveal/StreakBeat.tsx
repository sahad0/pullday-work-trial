import type { ComponentProps, RefObject } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { BurningFlame } from '@/components/BurningFlame';
import { spacing } from '@/theme';
import { playHaptics } from '@/utils/playHaptics';
import { scale } from '@/utils/scale';

import { RollingNumber } from './RollingNumber';
import type { Reward } from './useReward';
import { useStreakAnimation } from './useStreakAnimation';
import { WeekRow } from './WeekRow';

type AnimatedStyle = ComponentProps<typeof Animated.View>['style'];

const FLAME_WIDTH = scale(196);
const LIFT = scale(44); // Room below, so the block is a little above the middle, where it looks centred.

function streakLabel({ streak, bestStreak }: Reward): string {
  if (streak > 1) return 'DAY STREAK';
  return bestStreak > 1 ? 'A FRESH START' : 'YOUR FIRST DAY';
}

type Props = { reward: Reward; fadeStyle: AnimatedStyle; skipped: RefObject<boolean> };

// Beat 1, in the middle of the screen. It fades away in place with `fadeStyle`.
export function StreakBeat({ reward, fadeStyle, skipped }: Props) {
  const { streak, week } = reward;
  const label = streakLabel(reward);

  const celebrate = () => {
    if (skipped.current) return; // The number still lands while it fades away.
    playHaptics(['medium']);
    AccessibilityInfo.announceForAccessibility(`${streak} ${label}`);
  };
  const { today, sparks, land, igniteStyle, plusOneStyle, numberStyle, labelStyle } = useStreakAnimation(celebrate);

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        StyleSheet.absoluteFill,
        { alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xxl, paddingBottom: LIFT },
        fadeStyle,
      ]}
    >
      <Animated.View style={[{ transformOrigin: '50% 100%' }, igniteStyle]}>
        <BurningFlame size={FLAME_WIDTH} />
      </Animated.View>
      <Animated.View style={numberStyle}>
        <RollingNumber from={streak - 1} to={streak} plusOneStyle={plusOneStyle} sparks={sparks} onLanded={land} />
      </Animated.View>
      <Animated.View style={labelStyle}>
        <AppText variant="heading" color="accent" align="center">
          {label}
        </AppText>
      </Animated.View>
      {week ? (
        <View style={{ marginTop: scale(44) }}>
          <WeekRow week={week} today={today} />
        </View>
      ) : null}
    </Animated.View>
  );
}
