import type { ComponentProps, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import type { ServerCard } from '@/api/types';
import { AppText } from '@/components/AppText';
import { FitText } from '@/components/FitText';
import { Flame } from '@/components/Flame';
import { RARITY_EFFECTS } from '@/components/rarityEffects';
import { radius, spacing, typography, useTheme } from '@/theme';
import { formatCardName } from '@/utils/format';
import { scale } from '@/utils/scale';

// The words around the card: the streak, the two headlines and the name.

type AnimatedStyle = ComponentProps<typeof Animated.View>['style'];

type StreakLineProps = { streak: number; lit: SharedValue<number> };

// Yellow on the dark stage and purple on the cream one. In the middle of the change neither is shown.
export function StreakLine({ streak, lit }: StreakLineProps) {
  const text = `${streak}-DAY STREAK`;
  const darkStyle = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - 2 * lit.value) }));
  const creamStyle = useAnimatedStyle(() => ({ opacity: Math.max(0, 2 * lit.value - 1) }));

  return (
    <View accessible accessibilityLabel={`${streak} day streak`} style={{ alignItems: 'center', gap: spacing.xs }}>
      <Flame size={scale(51)} />
      <View>
        <Animated.View style={darkStyle}>
          <AppText variant="heading" color="accent" align="center">
            {text}
          </AppText>
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, creamStyle]}>
          <AppText variant="heading" color="primary" align="center">
            {text}
          </AppText>
        </Animated.View>
      </View>
    </View>
  );
}

// "It's yours." is larger than any size in the theme.
const READY_LINE = scale(55);
const YOURS = { fontSize: scale(65), lineHeight: scale(74), maxScale: 1.05 };

// "Your pull is ready." has two lines and "It's yours." has one. The face-down card waits this much
// lower, in the space of its name, and moves up when it turns.
export function cardDrop(fontScale: number): number {
  const ready = 2 * READY_LINE * Math.min(fontScale, typography.hero.maxScale) + spacing.sm;
  return ready - YOURS.lineHeight * Math.min(fontScale, YOURS.maxScale);
}

type HeadlineProps = { revealed: boolean; readyStyle: AnimatedStyle; yoursStyle: AnimatedStyle };

// Two headlines in one place. The second line of the first one hangs over the space below.
export function RevealHeadline({ revealed, readyStyle, yoursStyle }: HeadlineProps) {
  const { maxScale, ...yoursSize } = YOURS;

  return (
    <View style={{ marginTop: scale(4) }}>
      <Words shown={revealed} style={yoursStyle}>
        <AppText
          variant="hero"
          align="center"
          accessibilityRole="header"
          maxFontSizeMultiplier={maxScale}
          style={yoursSize}
        >
          It’s yours.
        </AppText>
      </Words>
      <Words shown={!revealed} style={[{ position: 'absolute', top: 0, left: 0, right: 0 }, readyStyle]}>
        <AppText
          variant="hero"
          color="textOnPrimary"
          align="center"
          accessibilityRole="header"
          style={{ lineHeight: READY_LINE, paddingBottom: spacing.sm }}
        >
          Your pull{'\n'}is ready.
        </AppText>
      </Words>
    </View>
  );
}

type CardNameProps = {
  card: ServerCard;
  width: number;
  revealed: boolean;
  minHeight: number;
  stampStyle: AnimatedStyle;
};

// The name, with its rarity as a stamp below it.
export function CardName({ card, width, revealed, minHeight, stampStyle }: CardNameProps) {
  const theme = useTheme();
  const { label, color } = RARITY_EFFECTS[card.rarity];

  return (
    <Words shown={revealed} style={{ minHeight, alignItems: 'center', justifyContent: 'center' }}>
      <FitText variant="display" width={width} align="center">
        {formatCardName(card.cardName)}
      </FitText>
      <Animated.View
        style={[
          {
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.xs,
            borderRadius: radius.full,
            backgroundColor: theme[color],
          },
          stampStyle,
        ]}
      >
        <AppText variant="label" weight="extraBold" color="onAccent">
          {label.toUpperCase()}
        </AppText>
      </Animated.View>
    </Words>
  );
}

// Words that are on the screen but not shown yet must also be silent for a screen reader.
function Words({ shown, style, children }: { shown: boolean; style: AnimatedStyle; children: ReactNode }) {
  return (
    <Animated.View
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      style={style}
    >
      {children}
    </Animated.View>
  );
}
