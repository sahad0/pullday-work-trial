import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { radius, spacing, useTheme, type ColorName } from '@/theme';
import { scale } from '@/utils/scale';

type Props = { label: string; background: ColorName; color?: ColorName };

export function Pill({ label, background, color = 'textPrimary' }: Props) {
  const theme = useTheme();

  return (
    <View
      style={{
        paddingHorizontal: scale(18),
        paddingVertical: spacing.xs,
        borderRadius: radius.full,
        backgroundColor: theme[background],
      }}
    >
      <AppText variant="label" color={color}>
        {label}
      </AppText>
    </View>
  );
}
