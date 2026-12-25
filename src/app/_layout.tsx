import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { ThemeProvider } from 'expo-router/react-navigation';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { queryClient } from '@/api/queryClient';
import { hasLanded, loadSavedSession, useSessionStatus } from '@/features/auth/session';
import { DailyReminder } from '@/features/reminder/DailyReminder';
import { fontFiles, radius } from '@/theme';
import { navigationTheme } from '@/theme/navigation';

SplashScreen.preventAutoHideAsync();
// Android 11 and older: no fade, because the logo lay over the first screen, which was already moving in.
// On newer Android the system removes the splash (plugins/with-system-splash-exit.js).
SplashScreen.setOptions({ duration: 0 });

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontFiles);
  const status = useSessionStatus();
  // If the fonts fail, the app still opens, with the system font.
  const ready = (fontsLoaded || fontError !== null) && status !== 'loading';

  useEffect(() => {
    loadSavedSession();
  }, []);

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <QueryClientProvider client={queryClient}>
          {/* Default for the screens that are not inside Screen yet. */}
          <StatusBar style="dark" />
          <ThemeProvider value={navigationTheme}>
            <Stack>
              {/* Signing in and the introduction are one screen, so nothing is replaced between them.
                  redirectTo: without it Expo Router picks its own fallback. */}
              <Stack.Protected guard={status !== 'signedIn'} redirectTo="(tabs)">
                <Stack.Screen name="login" options={{ animation: 'fade', headerShown: false }} />
              </Stack.Protected>
              <Stack.Protected guard={status === 'signedIn'} redirectTo="login">
                {/* After the flight from signing in, both screens show the same picture. */}
                <Stack.Screen
                  name="(tabs)"
                  options={{ animation: hasLanded() ? 'none' : 'fade', headerShown: false }}
                />
                {/* No back swipe on iOS: it would fight with swiping the cards. */}
                <Stack.Screen
                  name="challenge"
                  options={{ animation: 'fade', headerShown: false, gestureEnabled: false }}
                />
                <Stack.Screen name="reveal" options={{ animation: 'fade', headerShown: false }} />
                {/* See-through, so the card flies above the real binder. The page fades itself in and out. */}
                <Stack.Screen
                  name="card/[id]"
                  options={{ presentation: 'transparentModal', animation: 'none', headerShown: false }}
                />
                <Stack.Screen
                  name="sort"
                  options={{
                    presentation: 'formSheet',
                    sheetAllowedDetents: 'fitToContents',
                    sheetCornerRadius: radius.xl,
                    headerShown: false,
                  }}
                />
              </Stack.Protected>
              {/* Outside the guards, so the link pullday-test://dev-menu also opens it when signed out. */}
              <Stack.Screen
                name="dev-menu"
                options={{ presentation: 'modal', headerShown: false, gestureEnabled: false }}
              />
            </Stack>
            <DailyReminder />
          </ThemeProvider>
        </QueryClientProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
