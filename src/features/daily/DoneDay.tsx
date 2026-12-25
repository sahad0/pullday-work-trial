import type { ReactNode } from 'react';

import type { ServerDaily } from '@/api/types';

import { AllYoursCorner, WonCorner } from './CornerCards';
import { CornerPoster } from './CornerPoster';
import { doneLayout, MIN_HEIGHT, nextPullLines } from './doneLayout';
import { nextPullWords } from './nextPull';
import { openBinder } from './openBinder';
import { buttonTop } from './posterLayout';
import { TodayLayout } from './TodayLayout';
import { useNextPull } from './useNextPull';

type Props = { top: ReactNode; daily: ServerDaily; onRefresh: () => Promise<unknown> };

// The day is finished: the card that was won, and when the next one comes.
export function DoneDay({ top, daily, onRefresh }: Props) {
  const { day, reward } = daily;
  const hours = useNextPull(day);

  return (
    <TodayLayout
      poster="violet"
      button={{ label: 'View my binder', onPress: openBinder }}
      onRefresh={onRefresh}
    >
      {top}
      <CornerPoster
        minHeight={MIN_HEIGHT}
        layout={(width, height) => doneLayout(width, buttonTop(height))}
        lines={(layout) => nextPullLines(layout, hours)}
        spoken={nextPullWords(hours).spoken}
        isHeader
        corner={(width) =>
          reward ? <WonCorner card={reward} width={width} /> : <AllYoursCorner width={width} />
        }
      />
    </TodayLayout>
  );
}
