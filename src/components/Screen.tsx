import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets, type Edge } from 'react-native-safe-area-context';

import { spacing, useTheme } from '@/theme';

type Props = {
  children: ReactNode;
  edges?: Edge[];
  padded?: boolean;
  avoidKeyboard?: boolean;
};

const ALL_EDGES: Edge[] = ['top', 'bottom', 'left', 'right'];

// Handles the safe area, background, status bar and keyboard for a screen.
// Leave out 'top' under a native header and 'bottom' above the tab bar: they already add that space.
// `padded={false}` keeps only the safe area, for a screen with its own margins.
// `avoidKeyboard={false}` is for a screen without text fields: it keeps its size when a keyboard is still closing.
export function Screen({
  children,
  edges = ALL_EDGES,
  padded = true,
  avoidKeyboard = true,
}: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const inset = (edge: Edge) => (edges.includes(edge) ? insets[edge] : 0);

  const fill = { flex: 1, backgroundColor: theme.background };
  const padding = {
    paddingTop: inset('top') + (padded ? spacing.lg : 0),
    paddingBottom: inset('bottom') + (padded ? spacing.lg : 0),
    paddingLeft: inset('left') + (padded ? spacing.xl : 0),
    paddingRight: inset('right') + (padded ? spacing.xl : 0),
  };

  return (
    <>
      <StatusBar style="dark" />
      {/* "height" makes the screen shorter, so content at the bottom moves above the keyboard. */}
      <KeyboardAvoidingView enabled={avoidKeyboard} behavior="height" style={[fill, padding]}>
        {children}
      </KeyboardAvoidingView>
    </>
  );
}
