import { StyleSheet, TextInput, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { fontFamily, MIN_TOUCH, radius, spacing, typography, useTheme } from '@/theme';
import { scale } from '@/utils/scale';

type Props = { value: string; onChangeText: (text: string) => void };

export function SearchField({ value, onChangeText }: Props) {
  const theme = useTheme();

  return (
    <View
      style={{
        flex: 1,
        minHeight: MIN_TOUCH,
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: scale(14),
      }}
    >
      <FieldBackground />
      <Icon name="search" color="textSecondary" size={25} strokeWidth={2.2} />
      <TextInput
        testID="binder-search"
        value={value}
        onChangeText={onChangeText}
        placeholder="Search cards"
        placeholderTextColor={theme.textSecondary}
        accessibilityLabel="Search by card or set name"
        cursorColor={theme.primary}
        selectionColor={theme.primarySoft}
        returnKeyType="search"
        maxLength={100} // The server refuses a longer search.
        autoCorrect={false}
        autoCapitalize="none"
        maxFontSizeMultiplier={typography.label.maxScale}
        style={{
          flex: 1,
          minHeight: MIN_TOUCH,
          paddingHorizontal: spacing.sm,
          paddingVertical: 0,
          includeFontPadding: false,
          textAlignVertical: 'center',
          fontFamily: fontFamily.medium,
          fontSize: scale(15),
          color: theme.textPrimary,
        }}
      />
      {value ? (
        <IconButton
          icon="close"
          color="textSecondary"
          accessibilityLabel="Clear search"
          onPress={() => onChangeText('')}
        />
      ) : null}
    </View>
  );
}

// The design's field is 42 high. The touch area around it stays 48.
export function FieldBackground({ pressed = false }: { pressed?: boolean }) {
  const theme = useTheme();

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        {
          top: 3,
          bottom: 3,
          borderRadius: radius.lg,
          borderCurve: 'continuous',
          backgroundColor: pressed ? theme.primarySoft : theme.surfaceMuted,
        },
      ]}
    />
  );
}
