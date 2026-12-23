import { View } from 'react-native';

import { radius, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

type Props = { message: string; testID?: string };

export function ErrorPill({ message, testID }: Props) {
  const theme = useTheme();

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="alert"
      accessibilityLabel={message}
      accessibilityLiveRegion="polite"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
        borderRadius: radius.xl,
        borderCurve: 'continuous',
        backgroundColor: theme.dangerSoft,
      }}
    >
      <Icon name="alert" size={22} color="danger" />
      <AppText variant="label" color="danger" style={{ flex: 1 }}>
        {message}
      </AppText>
    </View>
  );
}
