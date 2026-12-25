import { useState } from 'react';

import type { ServerCard } from '@/api/types';
import { useMe } from '@/features/auth/useMe';
import { useCollection } from '@/features/collection/useCollection';
import { useDaily } from '@/features/daily/useDaily';
import { buildWeek, type WeekDay } from '@/features/daily/week';

import { loadUnrevealed } from './unrevealed';

export type Reward = {
  userId: string;
  day: string;
  streak: number;
  bestStreak: number;
  week?: WeekDay[];
  card: ServerCard;
};

type RewardState =
  | { status: 'nothing' } // no card waits to be revealed
  | { status: 'ownsEverything' } // the day is finished, and no new card is left to win
  | { status: 'won'; reward: Reward };

// The card that waits to be revealed, and everything the celebration shows. All of it is on the phone.
export function useReward(): RewardState {
  const { data: me } = useMe();
  const { data: daily } = useDaily();
  const { data: collection } = useCollection();

  // Read once, because the saved card is removed as soon as it is seen, and the screen still shows it.
  const [reward] = useState<Reward | undefined>(() => {
    const saved = me && loadUnrevealed(me.userId);
    if (!saved) return undefined;
    const { day, card, streak, bestStreak } = saved;
    const week = collection && buildWeek(day, me.lastCompletedDay, collection);
    return { userId: me.userId, day, streak, bestStreak, week, card };
  });

  if (reward) return { status: 'won', reward };
  return { status: daily?.completed && !daily.reward ? 'ownsEverything' : 'nothing' };
}
