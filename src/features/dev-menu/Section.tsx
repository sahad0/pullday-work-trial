import type { ReactNode } from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { spacing, useTheme } from '@/theme';

type Props = { title: string; note?: string; children: ReactNode };

export function Section({ title, note, children }: Props) {
  const theme = useTheme();

  return (
    <View
      style={{
        gap: spacing.sm,
        paddingTop: spacing.md,
        borderTopWidth: 1,
        borderColor: theme.border,
      }}
    >
      <AppText variant="heading" accessibilityRole="header">
        {title}
      </AppText>
      {note ? (
        <AppText variant="label" weight="medium" color="textSecondary">
          {note}
        </AppText>
      ) : null}
      {children}
    </View>
  );
}
