import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Logo } from '@/components/Logo';
import { devMenuHold } from '@/features/dev-menu/devMenuHold';
import { SettingsButton } from '@/features/settings/SettingsButton';
import { spacing } from '@/theme';
import { formatMonthDay } from '@/utils/day';

import { Arrive } from './Arrive';
import { LOGO_ROW, TEXT_MARGIN } from './layout';

type Props = { day?: string; children?: ReactNode };

// `children` replaces the date on the right.
export function TodayHeader({ day, children }: Props) {
  return (
    <View style={{ paddingHorizontal: TEXT_MARGIN }}>
      <View style={{ height: LOGO_ROW, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable {...devMenuHold}>
          <Logo />
        </Pressable>
        <SettingsButton />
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
          // The key: an empty place first, and the date arrives later.
          <Arrive key={day} order={0}>
            <AppText testID="today-date" variant="large" weight="bold" color="textSecondary">
              {day ? formatMonthDay(day).toUpperCase() : ' '}
            </AppText>
          </Arrive>
        )}
      </View>
    </View>
  );
}
