import { View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { useTheme, type CardSkin } from '@/theme';
import { GIANT_BASELINE, GIANT_DOT, GIANT_LINE, GIANT_SPACING } from '@/utils/giantText';

import type { CardFlight } from './useCardFlight';

export const LINE_STEP = 0.976; // between two lines of the name, as a part of its size
export const DOT_GAP = 0.05; // before the full stop, the same way

type NameProps = {
  lines: string[];
  size: number;
  baseline: number; // of the first line, from the top of the screen
  label: string;
  unit: number;
  opacity: number;
  skin: CardSkin;
  flight: CardFlight;
};

// It rises from behind the card, and then the full stop drops in. Part of the picture and already very
// large, so it does not grow with the font size of the phone.
export function GiantName({
  lines,
  size,
  baseline,
  label,
  unit,
  opacity,
  skin,
  flight,
}: NameProps) {
  const theme = useTheme();
  const { progress } = flight;
  const riseStyle = useAnimatedStyle(() => {
    const shown = interpolate(progress.value, [0.45, 1], [0, 1], 'clamp');
    return { opacity: shown, transform: [{ translateY: (1 - shown) * size }] };
  });
  const dropStyle = useAnimatedStyle(() => {
    const shown = interpolate(progress.value, [0.8, 1], [0, 1], 'clamp');
    return {
      opacity: shown,
      transform: [{ translateY: (shown - 1) * size * 0.9 }, { rotate: `${9 * shown}deg` }],
    };
  });
  const dot = {
    width: GIANT_DOT.width * size,
    height: GIANT_DOT.height * size,
    borderRadius: GIANT_DOT.corner * size,
  };

  return (
    <Animated.View
      accessible
      accessibilityRole="header"
      accessibilityLabel={label}
      style={[
        { position: 'absolute', left: 22 * unit, right: 0, top: baseline - GIANT_BASELINE * size },
        riseStyle,
      ]}
    >
      {lines.map((line, index) => (
        <View
          key={index}
          style={{
            height: GIANT_LINE * size,
            marginBottom: (LINE_STEP - GIANT_LINE) * size,
            flexDirection: 'row',
            alignItems: 'flex-end',
          }}
        >
          <AppText
            weight="extraBold"
            allowFontScaling={false}
            numberOfLines={1}
            style={{
              fontSize: size,
              lineHeight: GIANT_LINE * size,
              letterSpacing: GIANT_SPACING * size,
              opacity,
            }}
          >
            {line}
          </AppText>
          {index === lines.length - 1 ? (
            <Animated.View
              style={[
                { marginLeft: DOT_GAP * size, marginBottom: (GIANT_LINE - GIANT_BASELINE) * size },
                dropStyle,
              ]}
            >
              <View
                style={[
                  dot,
                  {
                    position: 'absolute',
                    top: GIANT_DOT.edge * size,
                    backgroundColor: theme[skin.edge],
                  },
                ]}
              />
              <View
                style={[
                  dot,
                  {
                    borderWidth: GIANT_DOT.line * size,
                    borderColor: theme[skin.line],
                    backgroundColor: theme[skin.face],
                  },
                ]}
              />
            </Animated.View>
          ) : null}
        </View>
      ))}
    </Animated.View>
  );
}
