import { router } from 'expo-router';
import { View } from 'react-native';

import type { ServerCollection, ServerDaily, ServerMe } from '@/api/types';
import { AppText } from '@/components/AppText';
import { spacing } from '@/theme';

import { EarnedCard } from './EarnedCard';
import { Headline } from './Headline';
import { HeroCards } from './HeroCards';
import { TEXT_MARGIN } from './layout';
import { SavedProgress } from './SavedProgress';
import { StreakBadge } from './StreakBadge';
import { StreakHero } from './StreakHero';
import { Sunrise } from './Sunrise';
import { TodayHeader } from './TodayHeader';
import { TodayLayout } from './TodayLayout';
import { useDayOnPhone } from './useDayOnPhone';
import { WaitingCard } from './WaitingCard';
import { buildWeek } from './week';

type Props = {
  me: ServerMe;
  daily: ServerDaily;
  collection: ServerCollection;
  onRefresh: () => Promise<unknown>;
};

const openChallenge = () => router.push('/challenge');
const startButton = { label: 'Start daily pull', icon: 'next', onPress: openChallenge } as const;

// Picks what to show for the day: half done, card not revealed yet, done, missed yesterday, or ready to start.
export function TodayContent({ me, daily, collection, onRefresh }: Props) {
  const { saved, revealSeen } = useDayOnPhone(me.userId, daily.day);
  const total = daily.cards.length;

  if (saved > 0 && !daily.completed) {
    return (
      <TodayLayout button={{ ...startButton, label: 'Resume pull' }} onRefresh={onRefresh}>
        <TodayHeader>
          <StreakBadge streak={me.streak} />
        </TodayHeader>
        <SavedProgress saved={saved} total={total} />
        <Headline title={'Pick up where\nyou left off.'} />
        <HeroCards />
      </TodayLayout>
    );
  }

  const top = (
    <>
      <TodayHeader day={daily.day} />
      <StreakHero streak={me.streak} week={buildWeek(me, collection)} />
    </>
  );

  if (daily.reward && !revealSeen) {
    return (
      <TodayLayout
        button={{ label: 'Reveal my card', icon: 'next', onPress: () => router.push('/reveal') }}
        onRefresh={onRefresh}
      >
        {top}
        <Headline title="Your pull is ready." text="Your new card is waiting." />
        <WaitingCard rarity={daily.reward.rarity} />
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
        <Sunrise />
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
      <HeroCards />
    </TodayLayout>
  );
}
