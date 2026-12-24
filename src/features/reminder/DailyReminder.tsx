import { ConfirmSheet } from '@/components/ConfirmSheet';

import { formatTime } from './time';
import { useAsk } from './useAsk';
import { useOpenToday } from './useOpenToday';
import { useReminder } from './useReminder';
import { useSchedule } from './useSchedule';

// The whole reminder. Used once, in the root layout, so it also sees signing out. It shows only the question.
export function DailyReminder() {
  useSchedule();
  useOpenToday();
  const { asking, close } = useAsk();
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
