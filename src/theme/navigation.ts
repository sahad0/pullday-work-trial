import { DefaultTheme } from 'expo-router/react-navigation';

import { light } from './colors';

// Without this, the area behind a screen and its header flash grey and white.
export const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: light.background,
    card: light.background,
    text: light.textPrimary,
    primary: light.primary,
    border: light.border,
  },
};
