import { router } from 'expo-router';
import type { ReactNode } from 'react';

import { bigCardLayout, flipLines } from './bigCardLayout';
import { UnknownCorner } from './CornerCards';
import { CornerPoster } from './CornerPoster';
import { MIN_HEIGHT } from './doneLayout';
import { TodayLayout } from './TodayLayout';

type Props = { top: ReactNode; done: boolean; onRefresh: () => Promise<unknown> };

// The new card is there, and still face down.
export function UnrevealedDay({ top, done, onRefresh }: Props) {
  return (
    <TodayLayout
      poster="violet"
      button={{ label: 'Reveal my card', icon: 'next', onPress: () => router.push('/reveal') }}
      buttonGroupID="see-todays-card" // The same as on the won card: both lead to it.
      done={done}
      onRefresh={onRefresh}
    >
      {top}
      <CornerPoster
        minHeight={MIN_HEIGHT}
        layout={(width, height) => bigCardLayout(width, height, false)}
        lines={flipLines}
        spoken="Your card is ready"
        isHeader
        corner={(width) => <UnknownCorner width={width} />}
      />
    </TodayLayout>
  );
}
