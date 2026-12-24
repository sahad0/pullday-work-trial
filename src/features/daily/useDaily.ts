import { queryOptions, useQuery } from '@tanstack/react-query';

import { FRESH_FOR } from '@/api/cacheTimes';
import { api } from '@/api/client';
import { queryKeys } from '@/api/queryKeys';
import type { ServerDaily, ServerMe } from '@/api/types';
import { loadUnrevealed } from '@/features/reveal/unrevealed';
import { getToday, useToday } from '@/utils/today';

import { readPending } from './pending';
import { loadDaily, saveDaily } from './savedDaily';

export const dailyQuery = (today: string) =>
  queryOptions({
    queryKey: queryKeys.daily(today),
    queryFn: async ({ signal }) => {
      const { data } = await api.get<ServerDaily>('/daily', { signal });
      saveDaily(data);
      return data;
    },
    initialData: () => loadDaily(today),
    // The cards of a day never change. An answer for an earlier day is asked again.
    staleTime: ({ state: { data } }) => (data && data.day >= today ? FRESH_FOR.untilChanged : 0),
  });

export const useDaily = () => useQuery(dailyQuery(useToday()));

// Will Today show the two cards? /me is enough to know, so the flight does not wait for /daily.
// See TodayContent for the same choice with all data.
export function expectsHeroCards(me: ServerMe): boolean {
  const { userId, streak, lastCompletedDay } = me;
  if (loadUnrevealed(userId) || readPending(userId).length > 0) return false;
  return lastCompletedDay === null || (streak > 0 && lastCompletedDay < getToday());
}
