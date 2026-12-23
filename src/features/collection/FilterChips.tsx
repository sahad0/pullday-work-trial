import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { MIN_TOUCH, radius, spacing, useTheme } from '@/theme';
import { scale } from '@/utils/scale';

import { FILTERS, type Filter } from './binder';

type Props = { selected: Filter; onSelect: (filter: Filter) => void };

export function FilterChips({ selected, onSelect }: Props) {
  const theme = useTheme();

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.md }}>
      {FILTERS.map(({ key, label }) => {
        const active = key === selected;
        const idleColor = (pressed: boolean) => (pressed ? theme.primarySoft : theme.surfaceMuted);

        return (
          <Pressable
            key={key}
            testID={`filter-${key}`}
            onPress={() => onSelect(key)}
            accessibilityRole="button"
            accessibilityLabel={`${label} cards`}
            accessibilityState={{ selected: active }}
            style={{
              minWidth: scale(64),
              minHeight: MIN_TOUCH,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: scale(18),
              paddingVertical: spacing.sm,
            }}
          >
            {({ pressed }) => (
              <>
                {/* The design's chip is 34 high. The touch area around it stays 48. */}
                <View
                  style={[
                    StyleSheet.absoluteFill,
                    {
                      top: 7,
                      bottom: 7,
                      borderRadius: radius.full,
                      backgroundColor: active ? theme.primary : idleColor(pressed),
                    },
                  ]}
                />
                <AppText variant="label" color={active ? 'textOnPrimary' : 'textPrimary'}>
                  {label}
                </AppText>
              </>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
