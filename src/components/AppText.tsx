import { Text, type TextProps, type TextStyle } from 'react-native';

import {
  fontFamily,
  typography,
  useTheme,
  type ColorName,
  type FontWeight,
  type TextVariant,
} from '@/theme';

export type AppTextProps = TextProps & {
  variant?: TextVariant;
  weight?: FontWeight;
  color?: ColorName;
  align?: TextStyle['textAlign'];
};

export function AppText({
  variant = 'body',
  weight,
  color = 'textPrimary',
  align,
  style,
  ...rest
}: AppTextProps) {
  const theme = useTheme();
  const {
    fontSize,
    lineHeight,
    letterSpacing,
    maxScale,
    weight: defaultWeight,
  } = typography[variant];

  return (
    <Text
      maxFontSizeMultiplier={maxScale}
      {...rest}
      style={[
        {
          fontFamily: fontFamily[weight ?? defaultWeight],
          fontSize,
          lineHeight,
          letterSpacing,
          color: theme[color],
          textAlign: align,
        },
        style,
      ]}
    />
  );
}
