import { View, type LayoutChangeEvent } from 'react-native';

import type { ServerMe } from '@/api/types';

import { PullPoster } from './PullPoster';
import { SoftPoster } from './SoftPoster';
import { StreakHero } from './StreakHero';
import { StreakLine } from './StreakLine';
import { TodayHeader } from './TodayHeader';
import { TodayLayout } from './TodayLayout';
import { expectedDay } from './useDaily';

type Props = {
  me?: ServerMe; // Only after signing in. Any other time the streak moves in with the rest.
  onArtLayout?: (event: LayoutChangeEvent) => void;
};

// The same layout as the loaded screen, so nothing jumps when the data arrives. What moves in
// (the streak and its days) is left out, so it moves in once.
// After signing in the streak and the two cards are already in their place, so there the poster is yellow at once.
export function TodayLoading({ me, onArtLayout }: Props) {
  const day = me ? expectedDay(me) : 'unknown';
  const isSoft = day === 'unknown' || day === 'missed';

  return (
    <TodayLayout poster={isSoft ? 'soft' : day === 'pull' ? 'yellow' : undefined}>
      <TodayHeader />
      {me && day === 'other' ? (
        <StreakLine streak={me.streak} />
      ) : (
        <StreakHero streak={me?.streak} />
      )}
      {isSoft ? <SoftPoster /> : null}
      {day === 'pull' ? (
        <View onLayout={onArtLayout} style={{ flex: 1 }}>
          <PullPoster still />
        </View>
      ) : null}
    </TodayLayout>
  );
}
