import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';

import { completeDaily, getDaily } from '@/api/localServer';
import { queryKeys } from '@/api/queryKeys';
import type { ServerCollection, ServerCompleteResponse, ServerDaily, ServerMe } from '@/api/types';
import { prepareReveal } from '@/features/reveal/useBeat';

import { buildCompleteRequest, clearAnswers } from './progress';

export function useDaily() {
  return useQuery({ queryKey: queryKeys.daily, queryFn: getDaily, networkMode: 'always' });
}

// Sends the saved answers of one day. Safe to call again: the saved request id stays the same.
export function useCompleteDaily(userId: string, day: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => {
      // Before the answer comes back, so a kill at that moment does not skip the reveal.
      prepareReveal(userId, day);
      return completeDaily(buildCompleteRequest(userId, day));
    },
    networkMode: 'always',
    onSuccess: (response) => {
      showFinishedDay(queryClient, day, response);
      clearAnswers(userId, day);
    },
  });
}

// The answer of the server goes on the screen at once. The same data is also loaded again, but if that
// fails, the finished day, the streak and the new card are already right.
function showFinishedDay(queryClient: QueryClient, day: string, { reward, streak }: ServerCompleteResponse) {
  queryClient.setQueryData<ServerDaily>(
    queryKeys.daily,
    (daily) => daily && (daily.day === day ? { ...daily, completed: true, reward } : daily),
  );
  queryClient.setQueryData<ServerMe>(
    queryKeys.me,
    (me) => me && { ...me, streak, lastCompletedDay: day, todayCompleted: true },
  );
  queryClient.setQueryData<ServerCollection>(queryKeys.collection, (collection) => {
    if (!collection || !reward || collection.cardIds.includes(reward.id)) return collection;
    return {
      cardIds: [reward.id, ...collection.cardIds],
      items: [{ cardId: reward.id, acquiredDay: day }, ...collection.items],
    };
  });
  [queryKeys.daily, queryKeys.me, queryKeys.collection].forEach((queryKey) =>
    queryClient.invalidateQueries({ queryKey }),
  );
}
