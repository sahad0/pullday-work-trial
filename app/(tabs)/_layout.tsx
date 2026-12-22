import { Tabs } from 'expo-router';

export default function TabLayout() {
  return (
    <Tabs>
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarButtonTestID: 'tab-today', tabBarIcon: () => null }} />
      <Tabs.Screen
        name="collection"
        options={{ title: 'Collection', tabBarButtonTestID: 'tab-collection', tabBarIcon: () => null }}
      />
    </Tabs>
  );
}
