import { useEffect } from 'react';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { useTheme } from '@/theme';

import { BUTTON_SHINE, LINEAR, tween } from './timing';

const BAND = 0.4; // its width, where 1 is the button

// One soft band of light that passes over the button when it arrives, and never comes back.
// The button cuts it off at its edge.
export function ButtonShine() {
  const white = useTheme().textOnPrimary;
  const passed = useSharedValue(0);

  useEffect(() => {
    passed.value = tween(BUTTON_SHINE, 1, LINEAR);
  }, [passed]);

  // From just outside the left side to just outside the right side. 100% is the width of the band.
  const style = useAnimatedStyle(() => ({
    opacity: Math.sin(passed.value * Math.PI),
    transform: [{ translateX: `${-100 + passed.value * (100 + 100 / BAND)}%` }],
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          width: `${100 * BAND}%`,
          pointerEvents: 'none',
          // Clear before the sides of the band, so the slanted light has no straight cut.
          backgroundImage: `linear-gradient(105deg, ${white}00 15%, ${white}99, ${white}00 85%)`,
        },
        style,
      ]}
    />
  );
}
