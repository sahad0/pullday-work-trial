import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { radius, spacing, useTheme } from '@/theme';

export function SwipeHint() {
  const theme = useTheme();

  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        bottom: 0,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        borderRadius: radius.lg,
        backgroundColor: theme.surface,
      }}
    >
      <AppText variant="label" align="center" maxFontSizeMultiplier={1.25}>
        Swipe the card left, up or right
      </AppText>
    </View>
  );
}
