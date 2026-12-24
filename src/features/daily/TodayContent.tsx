import { router } from 'expo-router';
import { View } from 'react-native';

import type { ServerDaily, ServerMe, WonCard } from '@/api/types';
import { AppText } from '@/components/AppText';
import { ErrorPill } from '@/components/ErrorPill';
import { useUnrevealed } from '@/features/reveal/unrevealed';
import { spacing } from '@/theme';

import { Arrive } from './Arrive';
import { EarnedCard } from './EarnedCard';
import { Headline } from './Headline';
import { HeroCards } from './HeroCards';
import { useLanding } from './landing';
import { TEXT_MARGIN } from './layout';
import { useIsPending, useWasRefused } from './pending';
import { SavedProgress } from './SavedProgress';
import { StreakBadge } from './StreakBadge';
import { StreakHero } from './StreakHero';
import { Sunrise } from './Sunrise';
import { TodayHeader } from './TodayHeader';
import { TodayLayout } from './TodayLayout';
import { useSavedCount } from './useSavedCount';
import { WaitingCard } from './WaitingCard';
import { WaitingDay } from './WaitingDay';
import { buildWeek } from './week';

type Props = {
  me: ServerMe;
  daily: ServerDaily;
  collection?: WonCard[]; // Not there yet. Then the days of the week stay hidden.
  onRefresh: () => Promise<unknown>;
};

const openChallenge = () => router.push('/challenge');
const startButton = { label: 'Start daily pull', icon: 'next', onPress: openChallenge } as const;

// Picks what to show: a card not revealed yet (of any day), not sent yet, half done, done, missed yesterday, or ready to start.
export function TodayContent({ me, daily, collection, onRefresh }: Props) {
  const saved = useSavedCount(me.userId, daily.day);
  const unrevealed = useUnrevealed(me.userId);
  const isPending = useIsPending(me.userId, daily.day);
  const wasRefused = useWasRefused(me.userId);
  const landed = useLanding()?.landed;
  const total = daily.cards.length;

  const notice = wasRefused ? (
    <View style={{ paddingHorizontal: TEXT_MARGIN }}>
      <ErrorPill testID="day-refused" message="That day could not be counted." />
    </View>
  ) : null;

  const top = (
    <>
      <TodayHeader day={daily.day} />
      {notice}
      <StreakHero streak={me.streak} week={collection && buildWeek(daily.day, me.lastCompletedDay, collection)} />
    </>
  );

  if (unrevealed) {
    return (
      <TodayLayout
        button={{ label: 'Reveal my card', icon: 'next', onPress: () => router.push('/reveal') }}
        onRefresh={onRefresh}
      >
        {top}
        <Headline title="Your pull is ready." text="Your new card is waiting." />
        <WaitingCard />
      </TodayLayout>
    );
  }

  if (isPending && !daily.completed) return <WaitingDay top={top} onRefresh={onRefresh} />;

  if (saved > 0 && !daily.completed) {
    return (
      <TodayLayout button={{ ...startButton, label: 'Resume pull' }} onRefresh={onRefresh}>
        <TodayHeader>
          <StreakBadge streak={me.streak} />
        </TodayHeader>
        {notice}
        <SavedProgress saved={saved} total={total} />
        <Headline title={'Pick up where\nyou left off.'} />
        <HeroCards />
      </TodayLayout>
    );
  }

  if (daily.completed) {
    return (
      <TodayLayout
        button={{ label: 'View my binder', onPress: () => router.navigate('/collection') }}
        onRefresh={onRefresh}
      >
        <View testID="challenge-done" style={{ flex: 1 }}>
          {top}
          <Arrive order={2} style={{ flex: 1 }}>
            <View
              style={{
                flex: 1,
                justifyContent: 'center',
                gap: spacing.xxl,
                paddingVertical: spacing.xl,
                paddingHorizontal: TEXT_MARGIN,
              }}
            >
              <AppText variant="title" align="center" accessibilityRole="header">
                You're all set today.
              </AppText>
              {daily.reward ? <EarnedCard card={daily.reward} /> : null}
              <AppText variant="heading" weight="medium" align="center" maxFontSizeMultiplier={1.3}>
                {daily.reward ? 'Come back tomorrow.' : 'You own every card. Come back tomorrow.'}
              </AppText>
            </View>
          </Arrive>
        </View>
      </TodayLayout>
    );
  }

  const isNew = me.lastCompletedDay === null;
  if (!isNew && me.streak === 0) {
    return (
      <TodayLayout button={startButton} onRefresh={onRefresh}>
        {top}
        <Headline title="A fresh start." text={`Your best is ${me.bestStreak} days.`} align="center" />
        <Arrive order={2.5} style={{ flex: 1 }}>
          <Sunrise />
        </Arrive>
      </TodayLayout>
    );
  }

  return (
    <TodayLayout button={startButton} onRefresh={onRefresh}>
      {top}
      <Headline
        title={isNew ? 'Your first pull' : 'Your daily pull'}
        text={`${total} cards. 1 new collectible.`}
      />
      <HeroCards still={landed} />
    </TodayLayout>
  );
}
