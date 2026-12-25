import { Pressable, Switch, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { MIN_TOUCH, radius, spacing, useTheme } from '@/theme';

type Props = { label: string; text: string; on: boolean; onChange: () => void; testID?: string };

// The whole row is the switch, for the finger and for the screen reader. The real one only shows the state.
export function SwitchRow({ label, text, on, onChange, testID }: Props) {
  const theme = useTheme();

  return (
    <Pressable
      testID={testID}
      onPress={onChange}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={text}
      accessibilityState={{ checked: on }}
      // The padding is for the pressed colour. The margin keeps the text in line with the rest.
      style={({ pressed }) => ({
        minHeight: MIN_TOUCH,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.lg,
        margin: -spacing.sm,
        padding: spacing.sm,
        borderRadius: radius.lg,
        borderCurve: 'continuous',
        backgroundColor: pressed ? theme.lavender : undefined,
      })}
    >
      <View style={{ flex: 1 }}>
        <AppText variant="heading">{label}</AppText>
        <AppText color="textSecondary">{text}</AppText>
      </View>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Switch
          value={on}
          thumbColor={theme.surface}
          trackColor={{ true: theme.primary, false: theme.borderEdge }}
          ios_backgroundColor={theme.borderEdge}
        />
      </View>
    </Pressable>
  );
}
