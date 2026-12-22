import { Tabs } from 'expo-router';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { TabBar } from '@/components/TabBar';
import { signOut } from '@/features/auth/auth';

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerTitle: ({ children }) => <AppText variant="heading">{children}</AppText> }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Today',
          tabBarButtonTestID: 'tab-today',
          // Temporary, until the developer menu exists.
          headerRight: () => <Button testID="sign-out" variant="ghost" label="Sign out" onPress={signOut} />,
        }}
      />
      <Tabs.Screen name="collection" options={{ title: 'Binder', tabBarButtonTestID: 'tab-collection' }} />
    </Tabs>
  );
}
