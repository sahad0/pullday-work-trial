import { useState, type Ref } from 'react';
import { TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { fontFamily, radius, spacing, typography, useTheme } from '@/theme';

import { ErrorPill } from './ErrorPill';
import { Icon, type IconName } from './Icon';
import { IconButton } from './IconButton';
import { usePasswordEye } from './usePasswordEye';

const HEIGHT = 56;

type Props = Omit<TextInputProps, 'ref' | 'style' | 'secureTextEntry' | 'placeholder'> & {
  label: string;
  error?: string;
  icon?: IconName;
  secure?: boolean;
  ref?: Ref<TextInputInstance>;
};

export function TextField({ label, error, icon, secure = false, ...rest }: Props) {
  const theme = useTheme();
  const { hidden, toggle, keyboardType } = usePasswordEye(secure);
  const [focused, setFocused] = useState(false);

  // The border is always there, so the text does not move when it gets a colour.
  let borderColor = theme.field;
  if (focused) borderColor = theme.primary;
  if (error) borderColor = theme.danger;

  return (
    <View style={{ gap: spacing.sm }}>
      <View
        style={{
          minHeight: HEIGHT,
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: spacing.lg,
          paddingRight: spacing.xs,
          borderWidth: 2,
          borderColor,
          borderRadius: radius.xl,
          borderCurve: 'continuous',
          backgroundColor: theme.field,
        }}
      >
        {icon ? <Icon name={icon} color={focused ? 'primary' : 'textSecondary'} /> : null}
        <TextInput
          maxFontSizeMultiplier={typography.large.maxScale}
          {...rest}
          placeholder={label}
          placeholderTextColor={theme.textSecondary}
          cursorColor={theme.primary}
          selectionColor={theme.primarySoft}
          accessibilityLabel={error ? `${label}. ${error}` : label}
          secureTextEntry={hidden}
          keyboardType={keyboardType ?? rest.keyboardType}
          onFocus={(event) => {
            setFocused(true);
            rest.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            rest.onBlur?.(event);
          }}
          // No lineHeight here: on iOS it pushes the typed text off centre.
          style={{
            flex: 1,
            minHeight: HEIGHT - 4,
            paddingHorizontal: spacing.md,
            paddingVertical: 0,
            includeFontPadding: false,
            textAlignVertical: 'center',
            fontFamily: fontFamily.medium,
            fontSize: typography.large.fontSize,
            color: theme.textPrimary,
          }}
        />
        {secure ? (
          <IconButton
            icon={hidden ? 'eye' : 'eyeOff'}
            onPress={toggle}
            accessibilityLabel={
              hidden ? `Show ${label.toLowerCase()}` : `Hide ${label.toLowerCase()}`
            }
            color="textSecondary"
          />
        ) : null}
      </View>
      {error ? <ErrorPill message={error} /> : null}
    </View>
  );
}
