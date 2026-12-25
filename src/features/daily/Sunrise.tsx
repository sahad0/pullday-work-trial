import { useEffect } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '@/theme';
import { scale } from '@/utils/scale';
import { splashLeft } from '@/utils/splashLeft';

// Decoration for a fresh start: the sun comes up behind the hills.
export function Sunrise() {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const risen = useSharedValue(0);

  useEffect(() => {
    risen.value = withDelay(splashLeft() + 150, withSpring(1, { duration: 700, dampingRatio: 0.7 }));
  }, [risen]);

  const sunStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, risen.value * 2),
    transform: [{ translateY: (1 - risen.value) * 70 }],
  }));

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        flex: 1,
        minHeight: scale(210),
        alignItems: 'center',
        justifyContent: 'flex-end',
        overflow: 'hidden',
      }}
    >
      <Animated.View style={[{ position: 'absolute', bottom: scale(10) }, sunStyle]}>
        <Svg width={scale(250)} height={scale(200)} viewBox="0 0 250 200">
          <Path
            d="M125 8v34M70 21l15 31M180 21l-15 31M27 58l27 22M223 58l-27 22M8 108l33 6M242 108l-33 6"
            stroke={theme.accent}
            strokeWidth={11}
            strokeLinecap="round"
          />
          <Circle cx={125} cy={130} r={70} fill={theme.accent} />
        </Svg>
      </Animated.View>
      <Svg width={width} height={scale(110)} viewBox="0 0 400 110" preserveAspectRatio="none">
        <Path d="M0 50C70 0 130 20 200 45s130 10 200-25v90H0z" fill={theme.primarySoft} />
        <Path d="M0 85c90-45 160-30 230-8s110 8 170-17v50H0z" fill={theme.violet} />
      </Svg>
    </View>
  );
}
