import type { ReactNode } from 'react';
import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Logo } from '@/components/Logo';
import { SignOutButton } from '@/features/auth/SignOutButton';
import { spacing } from '@/theme';
import { formatMonthDay } from '@/utils/day';

import { TEXT_MARGIN } from './layout';

// `children` replaces the date on the right.
export function TodayHeader({ day, children }: { day?: string; children?: ReactNode }) {
  return (
    <View style={{ paddingHorizontal: TEXT_MARGIN }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Logo />
        <SignOutButton />
      </View>
      {/* Wraps, so the right side moves below the title when the font is very large. */}
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          columnGap: spacing.lg,
        }}
      >
        <AppText variant="hero" accessibilityRole="header">
          Today
        </AppText>
        {children ?? (
          <AppText testID="today-date" variant="large" weight="bold" color="textSecondary">
            {day ? formatMonthDay(day).toUpperCase() : ' '}
          </AppText>
        )}
      </View>
    </View>
  );
}
