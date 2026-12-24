import { useState, type ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';

import { PopIn } from '@/components/PopIn';

import { useLanding } from './landing';

type Props = { streak?: number; style?: ViewStyle; children: ReactNode };

// Around the number of the streak. The first number after signing in flew in with that picture. Any other
// number pops in.
export function StreakNumber({ streak, style, children }: Props) {
  const landed = useLanding()?.landed;
  const [landedStreak] = useState(landed ? streak : undefined);
  if (streak !== undefined && streak === landedStreak) return <View style={style}>{children}</View>;

  return (
    // The key replays the pop when the number changes.
    <PopIn key={streak} delay={80} style={style}>
      {children}
    </PopIn>
  );
}
