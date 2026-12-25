import type { BottomTabBarProps } from 'expo-router/js-tabs';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MIN_TOUCH, radius, spacing, useTheme } from '@/theme';
import { scale } from '@/utils/scale';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

const ICONS: Record<string, IconName> = { index: 'sun', collection: 'grid' };

// Our own bar because the built-in one has a fixed height, which clips labels at large font sizes.
export function TabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <Bar bottom={insets.bottom}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const focused = state.index === index;

        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) navigateToTab(route.key);
        };

        return (
          <Tab
            key={route.key}
            testID={options.tabBarButtonTestID}
            icon={ICONS[route.name]}
            title={options.title}
            focused={focused}
            onPress={onPress}
          />
        );
      })}
    </Bar>
  );
}

// Only a picture of the bar with Today open, for the moment before the real one is there.
export function TabBarPicture() {
  return (
    <Bar bottom={useSafeAreaInsets().bottom}>
      <Tab icon={ICONS.index} title="Today" focused />
      <Tab icon={ICONS.collection} title="Binder" focused={false} />
    </Bar>
  );
}

function Bar({ bottom, children }: { bottom: number; children: ReactNode }) {
  const theme = useTheme();

  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: 'row',
        paddingBottom: bottom,
        paddingHorizontal: scale(20),
        backgroundColor: theme.background,
      }}
    >
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: scale(20),
          right: scale(20),
          height: 1,
          backgroundColor: theme.border,
        }}
      />
      {children}
    </View>
  );
}

type TabProps = {
  icon: IconName;
  title?: string;
  focused: boolean;
  testID?: string;
  onPress?: () => void;
};

function Tab({ icon, title, focused, testID, onPress }: TabProps) {
  const theme = useTheme();
  const color = focused ? 'primary' : 'textSecondary';

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityLabel={title}
      accessibilityState={{ selected: focused }}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: MIN_TOUCH,
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: spacing.xs,
        paddingBottom: spacing.sm,
        borderRadius: radius.lg,
        backgroundColor: pressed ? theme.lavender : undefined,
      })}
    >
      <Icon name={icon} color={color} size={29} strokeWidth={1.7} />
      <AppText variant="label" color={color}>
        {title}
      </AppText>
      <View
        style={{
          width: scale(75),
          height: 4,
          marginTop: scale(6),
          borderRadius: radius.full,
          backgroundColor: focused ? theme.primary : undefined,
        }}
      />
    </Pressable>
  );
}
