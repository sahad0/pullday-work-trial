import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { SignOutButton } from '@/features/auth/SignOutButton';
import { useMe } from '@/features/auth/useMe';
import { MIN_TOUCH, spacing } from '@/theme';
import { scale } from '@/utils/scale';

import { BinderStreak } from './BinderStreak';
import { FieldBackground } from './SearchField';
import { GRID_SIDE } from './tile';
import { useSort } from './useSort';

// The search field, the filters and the count come from the screen, which owns their state.
type Props = { count: ReactNode; search: ReactNode; filters: ReactNode; notice?: ReactNode };

export function BinderHeader({ count, search, filters, notice }: Props) {
  const me = useMe();

  return (
    // The grid starts closer to the edge than the text, so the header adds the rest.
    <View style={{ paddingHorizontal: spacing.xl - GRID_SIDE, paddingTop: spacing.sm, paddingBottom: spacing.lg }}>
      <View style={{ flexDirection: 'row', gap: spacing.xs }}>
        {/* Wraps, so the streak moves below the logo when the font is very large. */}
        <View
          style={{
            flex: 1,
            minHeight: MIN_TOUCH,
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Logo />
          {me.data ? <BinderStreak streak={me.data.streak} /> : null}
        </View>
        <SignOutButton />
      </View>
      <AppText
        variant="display"
        accessibilityRole="header"
        style={{ fontSize: scale(47), letterSpacing: -1, marginTop: scale(9) }}
      >
        My binder
      </AppText>
      {count}
      {notice ? <View style={{ marginTop: spacing.md }}>{notice}</View> : null}
      <View style={{ flexDirection: 'row', gap: scale(10), marginTop: scale(17), marginBottom: scale(5) }}>
        {search}
        <SortButton />
      </View>
      {filters}
    </View>
  );
}

function SortButton() {
  const { sort } = useSort();

  return (
    <Pressable
      testID="binder-sort"
      onPress={() => router.navigate('/sort')}
      accessibilityRole="button"
      accessibilityLabel={`Sort. Now by ${sort.label}`}
      style={{
        minHeight: MIN_TOUCH,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingHorizontal: spacing.md,
      }}
    >
      {({ pressed }) => (
        <>
          <FieldBackground pressed={pressed} />
          <Icon name="sort" size={16} strokeWidth={2.2} />
          <AppText variant="label">Sort</AppText>
        </>
      )}
    </Pressable>
  );
}
