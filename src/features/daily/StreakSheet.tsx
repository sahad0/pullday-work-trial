import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Sheet } from '@/components/Sheet';
import { SheetHeader } from '@/components/SheetHeader';
import { formatDays } from '@/utils/format';

import { BestCorner } from './BestCorner';
import { CornerPoster } from './CornerPoster';
import { POSTER_PART, streakLayout, streakLines } from './streakLayout';
import type { WeekDay } from './week';
import { WeekRow } from './WeekRow';

type Props = {
  visible: boolean;
  onClose: () => void;
  streak: number;
  best: number;
  week?: WeekDay[];
};

// The last 7 days, the streak of now, and the best one.
export function StreakSheet({ visible, onClose, streak, best, week }: Props) {
  const { height } = useSafeAreaFrame();
  const { bottom } = useSafeAreaInsets();

  const poster = (
    <CornerPoster
      minHeight={height * POSTER_PART}
      layout={(posterWidth, posterHeight) => streakLayout(posterWidth, posterHeight, bottom)}
      lines={(layout) => streakLines(layout, streak)}
      spoken={`${streak} ${formatDays(streak)} in a row`}
      corner={(width) => <BestCorner color="gold" best={best} width={width} />}
    />
  );

  return (
    <Sheet visible={visible} onClose={onClose} art={poster}>
      <SheetHeader title="Your streak" closeTestID="streak-close" onClose={onClose} />
      <WeekRow week={week} style={{}} />
    </Sheet>
  );
}
