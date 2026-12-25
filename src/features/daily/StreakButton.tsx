import { useCallback, useState, type ReactNode } from 'react';
import { Pressable, type ViewStyle } from 'react-native';

import { useCloseOnLeave } from '@/features/reminder/useCloseOnLeave';
import { MIN_TOUCH } from '@/theme';

import { StreakSheet } from './StreakSheet';
import type { WeekDay } from './week';

export type StreakProps = {
  streak?: number;
  best?: number; // Not there while Today loads. Then a tap does nothing.
  week?: WeekDay[];
};

// Around the flame and the number, everywhere on Today. A tap opens the streak sheet.
export function StreakButton({
  streak,
  best,
  week,
  style,
  children,
}: StreakProps & { style: ViewStyle; children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const close = useCallback(() => setIsOpen(false), []);
  useCloseOnLeave(close);
  const disabled = best === undefined;

  return (
    <>
      <Pressable
        testID="streak-button"
        disabled={disabled}
        onPress={() => setIsOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={streak === undefined ? 'Loading your streak' : `${streak} day streak`}
        accessibilityHint={disabled ? undefined : 'Shows your best streak'}
        style={({ pressed }) => [{ minHeight: MIN_TOUCH, opacity: pressed ? 0.6 : 1 }, style]}
      >
        {children}
      </Pressable>
      {streak !== undefined && best !== undefined ? (
        <StreakSheet visible={isOpen} onClose={close} streak={streak} best={best} week={week} />
      ) : null}
    </>
  );
}
