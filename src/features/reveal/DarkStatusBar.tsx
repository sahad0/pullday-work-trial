import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import type { SharedValue } from 'react-native-reanimated';

import { useCrossing } from './timing';

type Props = {
  time: SharedValue<number>;
  darkAt: number; // the `time` from which the page is dark
  startsDark: boolean;
  leave: SharedValue<number>;
  lightAt: number; // the `leave` from which the page is light again
};

// White icons in the status bar while the page behind them is dark. It is its own component, so that a change
// in the middle of the moment does not draw the whole page again.
export function DarkStatusBar({ time, darkAt, startsDark, leave, lightAt }: Props) {
  const [dark, setDark] = useState(startsDark);
  useCrossing(time, darkAt, () => setDark(true));
  useCrossing(leave, lightAt, () => setDark(false));

  return dark ? <StatusBar style="light" /> : null;
}
