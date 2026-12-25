import { ConfirmSheet } from '@/components/ConfirmSheet';
import { useUser } from '@/features/auth/session';

import { formatTime } from './time';
import { useAsk } from './useAsk';
import { useOpenToday } from './useOpenToday';
import { useReminder } from './useReminder';
import { useSchedule } from './useSchedule';

// The whole reminder. Used once, in the root layout, so it also sees signing out. It shows only the question.
export function DailyReminder() {
  useSchedule();
  useOpenToday();
  const userId = useUser()?.userId;

  // Signed out, or the login expired: the question must not stay above the sign-in screen.
  // The key: each user starts without what the last one saw.
  return userId ? <ReminderQuestion key={userId} userId={userId} /> : null;
}

function ReminderQuestion({ userId }: { userId: string }) {
  const { asking, close } = useAsk(userId);
  const { time, turnOn, turnOff } = useReminder();

  return (
    <ConfirmSheet
      visible={asking}
      title="Want a reminder to keep your streak?"
      message={`Once a day at ${formatTime(time)}, only when you have not played yet.`}
      confirmLabel="Yes"
      confirmTestID="reminder-yes"
      cancelLabel="Not now"
      onConfirm={() => {
        close();
        turnOn();
      }}
      onCancel={() => {
        close();
        turnOff();
      }}
    />
  );
}
