import { Tabs } from 'expo-router/js-tabs';

import { AppText } from '@/components/AppText';
import { TabBar } from '@/components/TabBar';

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerTitle: ({ children }) => <AppText variant="heading">{children}</AppText> }}
    >
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarButtonTestID: 'tab-today', headerShown: false }} />
      <Tabs.Screen name="collection" options={{ title: 'Binder', tabBarButtonTestID: 'tab-collection' }} />
    </Tabs>
  );
}
