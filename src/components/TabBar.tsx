import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, View } from 'react-native';

import { MIN_TOUCH, radius, spacing, useTheme } from '@/theme';

import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

const ICONS: Record<string, IconName> = { index: 'sun', collection: 'grid' };

// Our own bar because the built-in one has a fixed height, which clips labels at large font sizes.
export function TabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const theme = useTheme();

  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: 'row',
        paddingBottom: insets.bottom,
        borderTopWidth: 1,
        borderColor: theme.border,
        backgroundColor: theme.background,
      }}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const focused = state.index === index;
        const color = focused ? 'primary' : 'textSecondary';

        const onPress = () => {
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigateToTab(route.key);
        };

        return (
          <Pressable
            key={route.key}
            testID={options.tabBarButtonTestID}
            onPress={onPress}
            accessibilityRole="tab"
            accessibilityLabel={options.title}
            accessibilityState={{ selected: focused }}
            style={{
              flex: 1,
              minHeight: MIN_TOUCH,
              alignItems: 'center',
              justifyContent: 'center',
              gap: spacing.xs,
              paddingTop: spacing.sm,
            }}
          >
            <Icon name={ICONS[route.name]} color={color} />
            <AppText variant="caption" weight="bold" color={color}>
              {options.title}
            </AppText>
            <View
              style={{
                width: '45%',
                height: 3,
                borderRadius: radius.full,
                backgroundColor: focused ? theme.primary : undefined,
              }}
            />
          </Pressable>
        );
      })}
    </View>
  );
}
