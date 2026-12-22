import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { queryClient } from '@/api/queryClient';
import { restoreSession } from '@/features/auth/auth';
import { useSessionStatus } from '@/features/auth/session';
import { fontFiles } from '@/theme';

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
          <Stack>
            <Stack.Protected guard={status === 'signedOut'}>
              <Stack.Screen name="login" options={{ headerShown: false }} />
            </Stack.Protected>
            <Stack.Protected guard={status === 'signedIn'}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="reveal" options={{ title: "Today's card", presentation: 'modal' }} />
              <Stack.Screen name="card/[id]" options={{ title: 'Card' }} />
            </Stack.Protected>
          </Stack>
        </QueryClientProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
