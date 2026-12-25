import { queryOptions, useQuery } from '@tanstack/react-query';

import { FRESH_FOR } from '@/api/cacheTimes';
import { api } from '@/api/client';
import { queryKeys } from '@/api/queryKeys';
import type { ServerDaily, ServerMe } from '@/api/types';
import { loadUnrevealed } from '@/features/reveal/unrevealed';
import { getToday, useToday } from '@/utils/today';

import { readPending } from './pending';
import { countAnswers } from './progress';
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

// What will Today show? 'pull' is the poster with the two cards. /me is enough to know, so the flight does not
// wait for /daily. See TodayContent for the same choice with all data.
export function expectedDay({
  userId,
  streak,
  lastCompletedDay,
}: ServerMe): 'pull' | 'missed' | 'other' {
  const today = getToday();
  if (loadUnrevealed(userId) || readPending(userId).length > 0 || countAnswers(userId, today) > 0)
    return 'other';
  if (lastCompletedDay === null) return 'pull';
  if (lastCompletedDay >= today) return 'other';
  return streak > 0 ? 'pull' : 'missed';
}
