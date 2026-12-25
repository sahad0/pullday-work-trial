import { MenuRow } from '@/components/MenuRow';
import { Sheet } from '@/components/Sheet';
import { SheetHeader } from '@/components/SheetHeader';
import { isTestAccount, useUser } from '@/features/auth/session';
import { SignOutButton } from '@/features/auth/SignOutButton';
import { openDevMenu } from '@/features/dev-menu/openDevMenu';
import { formatTime } from '@/features/reminder/time';
import { useIsAllowed, useReminder } from '@/features/reminder/useReminder';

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
    <Sheet
      visible={step !== 'closed'}
      onClose={close}
      onBack={step === 'reminder' ? toMenu : close}
    >
      {step === 'reminder' ? (
        <>
          <SheetHeader
            title="Reminder"
            back={{ label: 'Back to settings', testID: 'settings-back', onPress: toMenu }}
            closeTestID="settings-close"
            onClose={close}
          />
          <ReminderSettings isAllowed={isAllowed} />
        </>
      ) : (
        <>
          <SheetHeader title="Settings" closeTestID="settings-close" onClose={close} />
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
