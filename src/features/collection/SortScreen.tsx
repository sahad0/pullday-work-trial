import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { MIN_TOUCH, radius, spacing, useTheme } from '@/theme';

import { SORTS, type Sort } from './binder';
import { useSort } from './useSort';

// No flex: 1 here: the sheet is as tall as its content.
export default function SortScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { sort, setSort } = useSort();

  const choose = (key: Sort) => {
    setSort(key);
    router.back();
  };

  return (
    <View
      style={{
        gap: spacing.sm,
        paddingTop: spacing.md,
        paddingHorizontal: spacing.lg,
        paddingBottom: insets.bottom + spacing.lg,
        backgroundColor: theme.background,
      }}
    >
      {/* Android has no built-in sheet handle. */}
      <View
        style={{
          alignSelf: 'center',
          width: 44,
          height: 5,
          borderRadius: radius.full,
          backgroundColor: theme.primarySoft,
        }}
      />
      <AppText
        variant="heading"
        weight="extraBold"
        accessibilityRole="header"
        style={{ padding: spacing.sm }}
      >
        Sort by
      </AppText>
      <View accessibilityRole="radiogroup">
        {SORTS.map(({ key, label }) => (
          <SortOption
            key={key}
            label={label}
            selected={key === sort.key}
            onPress={() => choose(key)}
          />
        ))}
      </View>
    </View>
  );
}

type OptionProps = { label: string; selected: boolean; onPress: () => void };

function SortOption({ label, selected, onPress }: OptionProps) {
  const theme = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      style={({ pressed }) => ({
        minHeight: MIN_TOUCH,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius.lg,
        borderCurve: 'continuous',
        backgroundColor: selected || pressed ? theme.lavender : undefined,
      })}
    >
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: radius.full,
          borderWidth: selected ? 7 : 2,
          borderColor: selected ? theme.primary : theme.textSecondary,
        }}
      />
      <AppText weight={selected ? 'bold' : 'medium'} style={{ flex: 1 }}>
        {label}
      </AppText>
    </Pressable>
  );
}
