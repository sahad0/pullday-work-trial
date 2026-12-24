import { Linking, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { useReminder } from '@/features/reminder/useReminder';
import { radius, spacing, useTheme } from '@/theme';

import { SwitchRow } from './SwitchRow';
import { TimePicker } from './TimePicker';

// `isAllowed` is undefined until the phone has answered.
export function ReminderSettings({ isAllowed }: { isAllowed?: boolean }) {
  const { on, time, turnOn, turnOff, setTime } = useReminder();

  return (
    <View style={{ gap: spacing.lg }}>
      <SwitchRow
        testID="reminder-switch"
        label="Daily reminder"
        text="Only on days you have not played."
        on={on}
        onChange={on ? turnOff : turnOn}
      />
      {on && isAllowed === false ? <NotAllowed /> : null}
      {on ? <TimePicker time={time} onChange={setTime} /> : null}
    </View>
  );
}

// The phone blocks our notifications. Only the user can change that, in the settings of the phone.
function NotAllowed() {
  const theme = useTheme();

  return (
    <View
      testID="reminder-blocked"
      style={{
        gap: spacing.md,
        padding: spacing.lg,
        borderRadius: radius.lg,
        borderCurve: 'continuous',
        backgroundColor: theme.accentSoft,
      }}
    >
      <AppText accessibilityLiveRegion="polite">Notifications are off for Pullday.</AppText>
      <Button
        testID="reminder-open-settings"
        variant="secondary"
        label="Open phone settings"
        onPress={() => Linking.openSettings()}
      />
    </View>
  );
}
