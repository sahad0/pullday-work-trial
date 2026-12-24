import type { ReactNode } from 'react';

import type { ServerDaily } from '@/api/types';

import { AllYoursCorner, WonCorner } from './CornerCards';
import { DoneCard } from './DoneCard';
import { pullLines } from './doneLayout';
import { nextPullWords } from './nextPull';
import { openBinder } from './openBinder';
import { TodayLayout } from './TodayLayout';
import { useNextPull } from './useNextPull';

type Props = { top: ReactNode; daily: ServerDaily; onRefresh: () => Promise<unknown> };

// The day is finished: the card that was won, and when the next one comes.
export function DoneDay({ top, daily, onRefresh }: Props) {
  const { day, reward } = daily;
  const hours = useNextPull(day);

  return (
    <TodayLayout onViolet button={{ label: 'View my binder', onPress: openBinder }} onRefresh={onRefresh}>
      {top}
      <DoneCard
        lines={(layout) => pullLines(layout, hours)}
        spoken={nextPullWords(hours).spoken}
        corner={(width) => (reward ? <WonCorner card={reward} width={width} /> : <AllYoursCorner width={width} />)}
      />
    </TodayLayout>
  );
}
