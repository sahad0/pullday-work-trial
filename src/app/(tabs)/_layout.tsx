import { Tabs } from 'expo-router/js-tabs';

import { TabBar } from '@/components/TabBar';
import { useServerSync } from '@/features/daily/useServerSync';

export default function TabLayout() {
  // Here, because the tabs stay open below every other screen while someone is signed in.
  useServerSync();

  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarButtonTestID: 'tab-today' }} />
      <Tabs.Screen
        name="collection"
        options={{ title: 'Binder', tabBarButtonTestID: 'tab-collection' }}
      />
    </Tabs>
  );
}
