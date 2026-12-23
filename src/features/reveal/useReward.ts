import { useState } from 'react';

import type { ServerCard } from '@/api/types';
import { useMe } from '@/features/auth/useMe';
import { useCollection } from '@/features/collection/useCollection';
import { useDaily } from '@/features/daily/useDaily';
import { buildWeek, type WeekDay } from '@/features/daily/week';

export type Reward = { userId: string; day: string; streak: number; bestStreak: number; week?: WeekDay[]; card: ServerCard };

type RewardState =
  | { status: 'loading' }
  | { status: 'failed'; retry: () => void; retrying: boolean }
  | { status: 'notFinished' } // cards left to sort today
  | { status: 'ownsEverything' } // the day is finished, and no new card is left to win
  | { status: 'won'; reward: Reward };

// Today's card and everything the celebration shows, from the data the app already loads.
export function useReward(): RewardState {
  const me = useMe();
  const daily = useDaily();
  const collection = useCollection();
  const [reward, setReward] = useState<Reward>();

  // Kept from the first moment it is known, so a refresh after midnight cannot take the card away.
  if (reward) return { status: 'won', reward };

  if (me.data && daily.data) {
    const { userId, streak, bestStreak } = me.data;
    const { day, completed, reward: card } = daily.data;
    if (!completed) return { status: 'notFinished' };
    if (!card) return { status: 'ownsEverything' };

    const week = collection.data && buildWeek(me.data, collection.data);
    const won = { userId, day, streak, bestStreak, week, card };
    setReward(won);
    return { status: 'won', reward: won };
  }

  const needed = [me, daily];
  if (needed.some((query) => query.isError || query.isPaused)) {
    return {
      status: 'failed',
      retry: () => needed.forEach((query) => query.refetch()),
      retrying: needed.some((query) => query.isFetching),
    };
  }
  return { status: 'loading' };
}
