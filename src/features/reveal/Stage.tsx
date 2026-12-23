import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

import { useCrossing } from './timing';

type Props = {
  dark: SharedValue<number>; // 0 is the violet of the streak, 1 is the dark stage of the waiting card
  lit: SharedValue<number>; // 1 is the cream of the app, for the card that is turned over
};

// The background in its three acts. The cream of the screen is at the bottom. The dark stage and the
// violet are still pictures above it, and only their opacity changes.
export function Stage({ dark, lit }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [isLit, setIsLit] = useState(() => lit.value === 1);
  useCrossing(lit, 0.5, () => setIsLit(true));

  // A layer that is covered by the one above it gets opacity 0, so the phone does not draw it.
  const dawnStyle = useAnimatedStyle(() => ({
    opacity: lit.value === 0 ? 0 : interpolate(lit.value, [0.3, 1], [0.7, 0], 'clamp'),
  }));
  const darkStyle = useAnimatedStyle(() => ({ opacity: dark.value === 0 ? 0 : 1 - lit.value }));
  const violetStyle = useAnimatedStyle(() => ({ opacity: 1 - dark.value }));

  return (
    <View
      testID="reveal-placeholder"
      pointerEvents="none"
      // Also behind the status bar and the home bar.
      style={[StyleSheet.absoluteFill, { top: -insets.top, bottom: -insets.bottom }]}
    >
      <StatusBar style={isLit ? 'dark' : 'light'} />
      {/* A thin violet between dark and cream. Without it the middle of the change is grey. */}
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.violet }, dawnStyle]} />
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            // A soft pool of light behind the card.
            backgroundImage: `radial-gradient(circle at 50% 54%, ${theme.stageInkLight} 25%, ${theme.stageInk} 75%)`,
          },
          darkStyle,
        ]}
      />
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundImage: `linear-gradient(${theme.stageStreak}, ${theme.stageStreakEnd})` },
          violetStyle,
        ]}
      />
    </View>
  );
}
