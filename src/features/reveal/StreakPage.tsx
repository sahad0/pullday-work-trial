import type { ComponentProps, RefObject } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { CARD_RATIO } from '@/components/BlankCard';
import { Flame, flameHeight } from '@/components/Flame';
import { Icon } from '@/components/Icon';
import { middleAt } from '@/features/onboarding/Page';
import { Word } from '@/features/onboarding/Word';
import { useTheme } from '@/theme';
import { weekdayLetter } from '@/utils/day';
import { formatCount } from '@/utils/format';
import { fitLine } from '@/utils/giantText';
import { playHaptics } from '@/utils/playHaptics';

import { RollNumber } from './RollNumber';
import { streakWord } from './streakWord';
import type { Reward } from './useReward';
import { useStreakAnimation } from './useStreakAnimation';

type AnimatedStyle = ComponentProps<typeof Animated.View>['style'];

const GROUND = 415; // The flame stands on this line, and the number a little above it.
// A longer number is smaller, and so is its flame.
const SIZES = [
  { flame: 190, x: 236, number: 230 },
  { flame: 160, x: 196, number: 164 },
  { flame: 120, x: 156, number: 126 }, // From 100 on, the number also gets smaller until it fits.
  { flame: 84, x: 132, number: 110 },
];
const RIGHT_EDGE = 382; // It jumps when it lands, so there is some space left at the edge.

type Props = { reward: Reward; fadeStyle: AnimatedStyle; skipped: RefObject<boolean> };

// Beat 1. It fades away in place with `fadeStyle`.
export function StreakPage({ reward, fadeStyle, skipped }: Props) {
  const { streak, week } = reward;
  const word = streakWord(reward);
  const [before, text] = [streak - 1, streak].map(formatCount);
  const size = SIZES[Math.min(SIZES.length, text.length) - 1];
  // The number of yesterday is on the screen too, and its digits can be wider.
  const numberSize =
    text.length > 2
      ? Math.min(...[before, text].map((n) => fitLine(n, size.number, RIGHT_EDGE - size.x)))
      : size.number;

  const celebrate = () => {
    if (skipped.current) return; // The number still lands while it fades away.
    playHaptics(['medium']);
    AccessibilityInfo.announceForAccessibility(`${streak} ${word}`);
  };
  const { today, land, igniteStyle, numberStyle, labelStyle } = useStreakAnimation(celebrate);

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, fadeStyle]}
    >
      <Animated.View
        style={[
          {
            position: 'absolute',
            left: 30,
            top: GROUND - flameHeight(size.flame),
            transformOrigin: '50% 100%',
          },
          igniteStyle,
        ]}
      >
        <Flame size={size.flame} />
      </Animated.View>
      <Animated.View
        style={[
          { position: 'absolute', left: size.x, top: GROUND - 23 - numberSize * 0.95 },
          numberStyle,
        ]}
      >
        <RollNumber from={before} to={text} size={numberSize} onLanded={land} />
      </Animated.View>
      <Animated.View
        style={[{ position: 'absolute', left: 28, top: 506, transformOrigin: 'left' }, labelStyle]}
      >
        <Word size={word.length > 10 ? 48 : 68} style={{}}>
          {word}
        </Word>
      </Animated.View>
      {week?.map(({ day, status }, index) => (
        <DayCard
          key={day}
          day={day}
          done={status === 'done'}
          x={58 + index * 49.3}
          today={index === week.length - 1 ? today : undefined}
        />
      ))}
    </Animated.View>
  );
}

const DAY = { width: 30, y: 638 };

// A tiny card for each of the last 7 days. The gold one is today, and it lands after the number.
function DayCard({
  day,
  done,
  x,
  today,
}: {
  day: string;
  done: boolean;
  x: number;
  today?: SharedValue<number>;
}) {
  const theme = useTheme();
  const [face, edge, text] = today
    ? (['accent', 'accentEdge', 'onAccent'] as const)
    : (['primary', 'primaryEdge', 'textOnPrimary'] as const);
  const style = useAnimatedStyle(() => {
    const shown = today ? today.value : 1;
    return { opacity: Math.min(1, shown), transform: [{ translateY: -14 * (1 - shown) }] };
  });
  const shape = {
    ...StyleSheet.absoluteFill,
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
  } as const;

  return (
    <>
      <View style={{ position: 'absolute', left: x - 24, top: 582, width: 48 }}>
        <AppText
          weight="extraBold"
          align="center"
          maxFontSizeMultiplier={1.3}
          style={{ fontSize: 16, lineHeight: 24 }}
        >
          {weekdayLetter(day)}
        </AppText>
      </View>
      <View style={middleAt(x, DAY.y, DAY.width, DAY.width / CARD_RATIO)}>
        <View
          style={[
            shape,
            { backgroundColor: theme.border, boxShadow: `0px 3px 0px ${theme.borderEdge}` },
          ]}
        />
        {done ? (
          <Animated.View
            style={[
              shape,
              { backgroundColor: theme[face], boxShadow: `0px 3px 0px ${theme[edge]}` },
              style,
            ]}
          >
            <Icon name="check" size={19} strokeWidth={3.6} color={text} />
          </Animated.View>
        ) : null}
      </View>
    </>
  );
}
