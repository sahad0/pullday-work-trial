import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { useUser } from '@/features/auth/session';

import { askPermission, isAllowed } from './notifications';
import { changeReminder, useSavedReminder } from './savedReminder';

// The choice of the user, and how to change it. useSchedule sees each change and does the rest.
export function useReminder() {
  const userId = useUser()?.userId ?? '';
  const reminder = useSavedReminder(userId);
  const isTurningOn = useRef(false); // Known at once, so a double tap asks once.

  return {
    ...reminder,
    // Saved after the answer, and also after a no. Then Settings says what is wrong, and the reminder
    // starts by itself when the user allows notifications in the system settings.
    turnOn: async () => {
      if (!userId || isTurningOn.current) return;
      isTurningOn.current = true;
      await askPermission().catch((error) =>
        console.warn('The permission could not be asked.', error),
      );
      isTurningOn.current = false;
      changeReminder(userId, { on: true });
    },
    turnOff: () => changeReminder(userId, { on: false }),
    setTime: (time: string) => changeReminder(userId, { time }),
  };
}

// Does the phone allow our notifications? Looks again when the app is opened, because the user can change it
// in the system settings. Undefined while the reminder is off, and until the phone has answered.
export function useIsAllowed(on: boolean): boolean | undefined {
  const [allowed, setAllowed] = useState<boolean>();

  useEffect(() => {
    if (!on) return;
    let current = true; // false: turned off or closed, so a late answer does not count.
    const keep = (answer: boolean) => {
      if (current) setAllowed(answer);
    };
    // Without an answer the last one stays.
    const check = () => isAllowed().then(keep, () => {});
    check();
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') check();
    });
    return () => {
      current = false;
      appState.remove();
      setAllowed(undefined);
    };
  }, [on]);

  return allowed;
}
