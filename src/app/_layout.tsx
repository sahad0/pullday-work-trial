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
import { restoreSession } from '@/features/auth/auth';
import { useSessionStatus } from '@/features/auth/session';
import { fontFiles } from '@/theme';
import { navigationTheme } from '@/theme/navigation';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontFiles);
  const status = useSessionStatus();
  // If the fonts fail, the app still opens, with the system font.
  const ready = (fontsLoaded || fontError !== null) && status !== 'loading';

  useEffect(() => {
    restoreSession();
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
              <Stack.Protected guard={status === 'signedOut'}>
                <Stack.Screen name="login" options={{ headerShown: false }} />
              </Stack.Protected>
              <Stack.Protected guard={status === 'signedIn'}>
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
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
                    sheetCornerRadius: 24,
                    headerShown: false,
                  }}
                />
              </Stack.Protected>
            </Stack>
          </ThemeProvider>
        </QueryClientProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
