import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { type AnimatedStyle } from 'react-native-reanimated';

import { AppText } from '@/components/AppText';
import { useTheme, type ColorName } from '@/theme';
import {
  GIANT_BASELINE,
  GIANT_DOT,
  GIANT_LINE,
  GIANT_OVERFLOW,
  GIANT_SPACING,
} from '@/utils/giantText';

import { PAGE } from './frames';

type Props = {
  children: string;
  size: number;
  color?: ColorName;
  dot?: { face: ColorName; edge: ColorName; line?: ColorName }; // a full stop that is a tiny thick card
  style: StyleProp<AnimatedStyle<StyleProp<ViewStyle>>>; // moves it from 0,0 of the page
};

// A giant word. Its left end, on the line it stands on, is at 0,0. It is part of the picture and already
// very large, so it does not grow with the font size of the phone.
export function Word({ children, size, color, dot, style }: Props) {
  const theme = useTheme();
  const top = -GIANT_BASELINE * size;

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: 0,
          top,
          width: PAGE.width,
          transformOrigin: [0, -top, 0],
          flexDirection: dot ? 'row' : 'column',
        },
        style,
      ]}
    >
      <AppText
        weight="extraBold"
        color={color}
        allowFontScaling={false}
        numberOfLines={1}
        style={{
          fontSize: size,
          lineHeight: GIANT_LINE * size,
          letterSpacing: GIANT_SPACING * size,
          overflow: GIANT_OVERFLOW,
        }}
      >
        {children}
      </AppText>
      {dot ? (
        <View
          style={{
            width: GIANT_DOT.width * size,
            height: GIANT_DOT.height * size,
            marginLeft: 0.09 * size,
            marginTop: (GIANT_BASELINE - GIANT_DOT.height) * size,
            borderRadius: GIANT_DOT.corner * size,
            borderWidth: GIANT_DOT.line * size,
            borderColor: theme[dot.line ?? dot.face],
            backgroundColor: theme[dot.face],
            boxShadow: `0px ${GIANT_DOT.edge * size}px 0px ${theme[dot.edge]}`,
            transform: [{ rotate: '9deg' }],
          }}
        />
      ) : null}
    </Animated.View>
  );
}
