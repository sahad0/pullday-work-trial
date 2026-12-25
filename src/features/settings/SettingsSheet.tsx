import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ICON_SPACE, IconButton } from '@/components/IconButton';
import { MenuRow } from '@/components/MenuRow';
import { Sheet } from '@/components/Sheet';
import { isTestAccount, useUser } from '@/features/auth/session';
import { SignOutButton } from '@/features/auth/SignOutButton';
import { openDevMenu } from '@/features/dev-menu/openDevMenu';
import { formatTime } from '@/features/reminder/time';
import { useIsAllowed, useReminder } from '@/features/reminder/useReminder';
import { spacing } from '@/theme';

import { ReminderSettings } from './ReminderSettings';

export type SettingsStep = 'closed' | 'menu' | 'reminder';

type Props = { step: SettingsStep; onStep: (step: SettingsStep) => void };

// One sheet with two steps, so nothing closes and opens again on the way to the reminder.
export function SettingsSheet({ step, onStep }: Props) {
  const close = () => onStep('closed');
  const toMenu = () => onStep('menu');
  // Closed first: the sheet is a window above every screen, so it would cover the menu.
  const toDevMenu = () => {
    close();
    openDevMenu();
  };
  const user = useUser();
  // Asked here and not in the steps, so the answer is known before the sheet opens.
  const { on } = useReminder();
  const isAllowed = useIsAllowed(on);

  return (
    <Sheet visible={step !== 'closed'} onClose={close} onBack={step === 'reminder' ? toMenu : close}>
      {step === 'reminder' ? (
        <>
          <Header title="Reminder" onBack={toMenu} onClose={close} />
          <ReminderSettings isAllowed={isAllowed} />
        </>
      ) : (
        <>
          <Header title="Settings" onClose={close} />
          <ReminderRow isAllowed={isAllowed} onPress={() => onStep('reminder')} />
          {user && isTestAccount(user) ? (
            <MenuRow testID="settings-dev-menu" label="Developer menu" onPress={toDevMenu} />
          ) : null}
          <SignOutButton />
        </>
      )}
    </Sheet>
  );
}

function ReminderRow({ isAllowed, onPress }: { isAllowed?: boolean; onPress: () => void }) {
  const { on, time } = useReminder();

  let value: string | undefined; // Nothing until the phone has answered.
  if (!on) value = 'Off';
  else if (isAllowed === true) value = formatTime(time);
  else if (isAllowed === false) value = 'Blocked'; // by the phone. The next step says how to change it.

  return <MenuRow testID="reminder-row" label="Reminder" value={value} onPress={onPress} />;
}

type HeaderProps = { title: string; onBack?: () => void; onClose: () => void };

// The margins line up the icons themselves with the content below.
function Header({ title, onBack, onClose }: HeaderProps) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {onBack ? (
        <View style={{ marginLeft: -ICON_SPACE }}>
          <IconButton testID="settings-back" icon="arrowLeft" accessibilityLabel="Back to settings" onPress={onBack} />
        </View>
      ) : null}
      {/* The padding: without it Android cuts the tail of the "g". */}
      <AppText variant="title" accessibilityRole="header" style={{ flex: 1, paddingBottom: spacing.xs }}>
        {title}
      </AppText>
      <View style={{ marginRight: -ICON_SPACE }}>
        <IconButton testID="settings-close" icon="close" accessibilityLabel="Close" onPress={onClose} />
      </View>
    </View>
  );
}
