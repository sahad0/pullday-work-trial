import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spacing, useTheme, type ColorName } from '@/theme';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  background?: ColorName;
};

// Room kept between the focused field and the keyboard, enough for a second field,
// an error and the button below it.
const KEYBOARD_GAP = 250;

// Every screen goes inside this. It handles the safe area, background, status bar and keyboard.
export function Screen({ children, scroll = false, background = 'background' }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const fill = { flex: 1, backgroundColor: theme[background] };
  const padding = {
    paddingTop: insets.top + spacing.lg,
    paddingBottom: insets.bottom + spacing.lg,
    paddingLeft: insets.left + spacing.xl,
    paddingRight: insets.right + spacing.xl,
  };

  return (
    <>
      <StatusBar style="dark" />
      {scroll ? (
        <KeyboardAwareScrollView
          bottomOffset={KEYBOARD_GAP}
          keyboardShouldPersistTaps="handled"
          style={fill}
          contentContainerStyle={[{ flexGrow: 1 }, padding]}
        >
          {children}
        </KeyboardAwareScrollView>
      ) : (
        // "height" makes the screen shorter, so content at the bottom moves above the keyboard.
        <KeyboardAvoidingView behavior="height" style={[fill, padding]}>
          {children}
        </KeyboardAvoidingView>
      )}
    </>
  );
}
