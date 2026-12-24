import { queryOptions, useQuery } from '@tanstack/react-query';

import { FRESH_FOR } from '@/api/cacheTimes';
import { api } from '@/api/client';
import { queryKeys } from '@/api/queryKeys';
import type { ServerDaily, ServerMe } from '@/api/types';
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
    // The cards of a day never change. But a day made on the phone (it has no `next`), or an answer for
    // an earlier day, is only used until the server answers.
    staleTime: ({ state: { data } }) => (data?.next && data.day >= today ? FRESH_FOR.untilChanged : 0),
  });

export const useDaily = () => useQuery(dailyQuery(useToday()));

// Will Today show the two cards? /me is enough to know, so the flight does not wait for /daily.
// See TodayContent for the same choice with all data.
export function expectsHeroCards(me: ServerMe): boolean {
  const { userId, streak, lastCompletedDay } = me;
  if (readPending(userId).length > 0) return false;
  return lastCompletedDay === null || (streak > 0 && lastCompletedDay < getToday());
}
