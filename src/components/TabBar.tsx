import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, View } from 'react-native';

import { MIN_TOUCH, radius, spacing, useTheme } from '@/theme';
import { scale } from '@/utils/scale';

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
            <Icon name={ICONS[route.name]} color={color} size={29} strokeWidth={1.7} />
            <AppText variant="label" color={color}>
              {options.title}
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
      })}
    </View>
  );
}
