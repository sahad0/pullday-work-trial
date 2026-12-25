import { useMutation } from '@tanstack/react-query';
import { useEffect, type ReactNode } from 'react';

import { useIsOnline } from '@/api/queryClient';

import { bigCardLayout, savedLines } from './bigCardLayout';
import { UnknownCorner } from './CornerCards';
import { CornerPoster } from './CornerPoster';
import { MIN_HEIGHT } from './doneLayout';
import { sendPending } from './sendPending';
import { TodayLayout } from './TodayLayout';

type Props = { top: ReactNode; isNewDay: boolean; onRefresh: () => Promise<unknown> };

// All cards are sorted, and the server does not have the finished day yet. When it does, the saved list
// changes and Today shows the next state by itself. `isNewDay`: midnight passed since then. The new cards wait
// until the finished day is sent and its card is revealed.
export function WaitingDay({ top, isNewDay, onRefresh }: Props) {
  // 'always': without internet it fails at once, instead of waiting for a connection.
  const {
    mutate: send,
    isPending: isSending,
    error,
  } = useMutation({ mutationFn: sendPending, networkMode: 'always' });
  // Joins the request that is already running, or starts one. So `error` is there only after a try that failed.
  useEffect(() => send(), [send]);

  const offline = !useIsOnline(); // Not from `error`: it can be from before the internet came back.

  const offlineLines = isNewDay
    ? ['Go online for your card,', 'then today’s pull']
    : ['Your card comes when', 'you’re back online'];
  const onlineLines = error
    ? ['We could not', 'send it yet']
    : ['Sending your day…', 'Your card comes next'];
  const [first, second] = offline ? offlineLines : onlineLines;

  return (
    <TodayLayout
      poster="violet"
      done={!isNewDay}
      button={{ label: 'Try again', onPress: () => send(), loading: isSending }}
      onRefresh={onRefresh}
    >
      {top}
      <CornerPoster
        minHeight={MIN_HEIGHT}
        layout={(width, height) => bigCardLayout(width, height, true)}
        lines={(layout) => savedLines(layout, first, second)}
        spoken={`All saved. ${first} ${second}.`}
        isHeader
        corner={(width) => <UnknownCorner width={width} />}
      />
    </TodayLayout>
  );
}
