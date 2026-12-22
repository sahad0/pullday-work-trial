import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="auto" />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="reveal" options={{ title: "Today's card", presentation: 'modal' }} />
        <Stack.Screen name="card/[id]" options={{ title: 'Card' }} />
      </Stack>
    </>
  );
}
