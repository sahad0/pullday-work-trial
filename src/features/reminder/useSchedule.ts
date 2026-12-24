import { getCalendars } from 'expo-localization';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useUser } from '@/features/auth/session';
import { usePending } from '@/features/daily/pending';
import { loadDaily } from '@/features/daily/savedDaily';
import { useToday } from '@/utils/today';

import { setNotifications } from './notifications';
import { useSavedReminder } from './savedReminder';
import { getProgress, nextReminders, reminderText } from './schedule';

const USUAL_CARDS = 8; // Until the first answer of /daily.
const NOBODY = { today: '', lastCompletedDay: null, streak: 0 };

// Keeps the scheduled notifications right. Everything it needs is on the phone, so it works offline.
export function useSchedule() {
  const user = useUser();
  const userId = user?.userId ?? '';
  const { on, time } = useSavedReminder(userId);

  const unsent = usePending(userId);
  const today = useToday();
  const { day, todayDone, streak } = getProgress(today, user ?? NOBODY, unsent);

  useEffect(() => {
    // Signed out, or turned off: this removes what was scheduled.
    const update = () => {
      const timeZone = getCalendars()[0].timeZone ?? undefined;
      // The clock of the phone, not of the server, because the phone shows the notification by its own clock.
      const reminders = userId && on ? nextReminders(new Date(), time, todayDone, timeZone) : [];
      const cards = loadDaily(day)?.config.cardsPerDay ?? USUAL_CARDS;
      setNotifications(reminders.map(({ at, keepsStreak }) => ({ at, ...reminderText(cards, keepsStreak ? streak : 0) })));
    };
    update();
    // Opened again: the time, the timezone or the permission can be different.
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });
    return () => appState.remove();
  }, [userId, on, time, day, todayDone, streak]);
}
