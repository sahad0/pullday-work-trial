import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { spacing, typography, useTheme, type ColorName } from '@/theme';
import { scale } from '@/utils/scale';

import { AppText } from './AppText';

// `maxScale` is how far the font size of the phone can enlarge it, for a row with little room.
export function Logo({ maxScale }: { maxScale?: number }) {
  const theme = useTheme();

  return (
    <View
      accessible
      accessibilityLabel="Pullday"
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}
    >
      <LogoMark width={scale(29)} color="primary" fill={theme.surface} />
      <AppText variant="subhead" maxFontSizeMultiplier={maxScale ?? typography.subhead.maxScale}>
        pullday
        <AppText variant="subhead" color="primary">
          .
        </AppText>
      </AppText>
    </View>
  );
}

type LogoMarkProps = { width: number; color: ColorName; fill?: string };

// Two stacked cards. `fill` is the inside of the card at the back.
export function LogoMark({ width, color, fill = 'none' }: LogoMarkProps) {
  const theme = useTheme();

  return (
    <Svg width={width} height={width} viewBox="0 -2 29 29">
      <Path
        d="M14 2C12 .9 10.5 1 8 1 6 1 5 2 4.6 3.6L1 19c-.3 1.5 0 2.2 1 2.8l5 3.2c1 .7 1.6.9 3 .8l6.5-.5"
        fill={fill}
        stroke={theme[color]}
        strokeWidth={1.4}
      />
      <Path
        d="M10 4.2C9.7 2.7 10.5 1.9 12 1.9l11-.3c1.6 0 2.7.8 3 2.3l2.7 16.6c.3 2.5-.9 4-3.2 4.1l-9 .6z"
        fill={theme[color]}
      />
    </Svg>
  );
}
