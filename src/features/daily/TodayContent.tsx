import { router } from 'expo-router';
import { View } from 'react-native';

import type { ServerDaily, ServerMe, WonCard } from '@/api/types';
import { ErrorPill } from '@/components/ErrorPill';
import { useUnrevealed } from '@/features/reveal/unrevealed';
import { useToday } from '@/utils/today';

import { DoneDay } from './DoneDay';
import { Headline } from './Headline';
import { HeroCards } from './HeroCards';
import { useLanding } from './landing';
import { TEXT_MARGIN } from './layout';
import { usePending, useWasRefused } from './pending';
import { PullPoster } from './PullPoster';
import { SavedProgress } from './SavedProgress';
import { StreakBadge } from './StreakBadge';
import { StreakHero } from './StreakHero';
import { StreakLine } from './StreakLine';
import { TodayHeader } from './TodayHeader';
import { TodayLayout } from './TodayLayout';
import { UnrevealedDay } from './UnrevealedDay';
import { useSavedCount } from './useSavedCount';
import { WaitingDay } from './WaitingDay';
import { buildWeek } from './week';

type Props = {
  me: ServerMe;
  daily?: ServerDaily; // Missing on a new day without internet. A finished day before it is still shown.
  collection?: WonCard[]; // Not there yet. Then the days of the week stay hidden.
  onRefresh: () => Promise<unknown>;
};

const openChallenge = () => router.push('/challenge');
const startButton = { label: 'Start daily pull', icon: 'next', onPress: openChallenge } as const;

// Picks what to show: a card not revealed yet (of any day), not sent yet, half done, done, missed yesterday, or ready to start.
// The first two come before the cards of a new day, so the phone never has two cards to reveal.
export function TodayContent({ me, daily, collection, onRefresh }: Props) {
  const today = useToday();
  const day = daily?.day ?? today;
  const saved = useSavedCount(me.userId, day);
  const unrevealed = useUnrevealed(me.userId);
  const unsentDay = usePending(me.userId)[0]?.day;
  const wasRefused = useWasRefused(me.userId);
  const landed = useLanding()?.landed;
  const week = collection && buildWeek(day, me.lastCompletedDay, collection, unsentDay);

  const notice = wasRefused ? (
    <View style={{ paddingHorizontal: TEXT_MARGIN }}>
      <ErrorPill testID="day-refused" message="That day could not be counted." />
    </View>
  ) : null;

  // When all cards are sorted the streak is small, and leaves the room to the violet poster.
  const makeTop = (Streak: typeof StreakHero | typeof StreakLine) => (
    <>
      <TodayHeader day={day} />
      {notice}
      <Streak streak={me.streak} best={me.bestStreak} week={week} />
    </>
  );
  const top = makeTop(StreakHero);
  const smallTop = makeTop(StreakLine);

  if (unrevealed)
    return <UnrevealedDay top={smallTop} done={daily?.completed ?? false} onRefresh={onRefresh} />;

  if (unsentDay && !daily?.completed) {
    return <WaitingDay top={smallTop} isNewDay={unsentDay < day} onRefresh={onRefresh} />;
  }

  if (!daily) return null; // TodayScreen shows that the cards are not here.
  const total = daily.cards.length;

  if (saved > 0 && !daily.completed) {
    return (
      <TodayLayout button={{ ...startButton, label: 'Resume pull' }} onRefresh={onRefresh}>
        <TodayHeader>
          <StreakBadge streak={me.streak} best={me.bestStreak} week={week} />
        </TodayHeader>
        {notice}
        <SavedProgress saved={saved} total={total} />
        <Headline title={'Pick up where\nyou left off.'} />
        <HeroCards />
      </TodayLayout>
    );
  }

  if (daily.completed) return <DoneDay top={smallTop} daily={daily} onRefresh={onRefresh} />;

  const text = `${total} cards. 1 new collectible.`;
  const neverFinished = me.lastCompletedDay === null;
  if (!neverFinished && me.streak === 0) {
    return (
      <TodayLayout poster="yellow" button={startButton} onRefresh={onRefresh}>
        {top}
        <PullPoster words={{ first: 'fresh', second: 'start', text }} best={me.bestStreak} />
      </TodayLayout>
    );
  }

  // Someone can have cards from before, without a finished day.
  const first = neverFinished && collection?.length === 0 ? 'first' : 'daily';
  return (
    <TodayLayout poster="yellow" button={startButton} onRefresh={onRefresh}>
      {top}
      <PullPoster words={{ intro: 'your', first, second: 'pull', text }} still={landed} />
    </TodayLayout>
  );
}
