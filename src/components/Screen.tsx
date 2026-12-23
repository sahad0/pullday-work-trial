import { StatusBar } from 'expo-status-bar';
import type { ReactElement, ReactNode } from 'react';
import type { RefreshControlProps } from 'react-native';
import { KeyboardAvoidingView, KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';

import { spacing, useTheme, type ColorName } from '@/theme';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  background?: ColorName;
  edges?: Edge[];
  padded?: boolean;
  refreshControl?: ReactElement<RefreshControlProps>;
};

const ALL_EDGES: Edge[] = ['top', 'bottom', 'left', 'right'];

// Room kept between the focused field and the keyboard, enough for a second field,
// an error and the button below it.
const KEYBOARD_GAP = 250;

// Handles the safe area, background, status bar and keyboard for a screen.
// Leave out 'top' under a native header and 'bottom' above the tab bar: they already add that space.
// `padded={false}` keeps only the safe area, for a screen with its own margins.
// `scroll` is for short content. A long list needs its own FlashList, not this.
export function Screen({
  children,
  scroll = false,
  background = 'background',
  edges = ALL_EDGES,
  padded = true,
  refreshControl,
}: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const inset = (edge: Edge) => (edges.includes(edge) ? insets[edge] : 0);

  const fill = { flex: 1, backgroundColor: theme[background] };
  const padding = {
    paddingTop: inset('top') + (padded ? spacing.lg : 0),
    paddingBottom: inset('bottom') + (padded ? spacing.lg : 0),
    paddingLeft: inset('left') + (padded ? spacing.xl : 0),
    paddingRight: inset('right') + (padded ? spacing.xl : 0),
  };

  return (
    <>
      <StatusBar style="dark" />
      {scroll ? (
        <KeyboardAwareScrollView
          bottomOffset={KEYBOARD_GAP}
          keyboardShouldPersistTaps="handled"
          refreshControl={refreshControl}
          // A margin and not padding, so scrolled content does not run under the clock.
          style={[fill, { marginTop: inset('top') }]}
          contentContainerStyle={[{ flexGrow: 1 }, padding, { paddingTop: padded ? spacing.lg : 0 }]}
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
