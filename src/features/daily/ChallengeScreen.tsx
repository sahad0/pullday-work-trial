import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import type { ServerDaily } from '@/api/types';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { useMe } from '@/features/auth/useMe';

import { AllSorted } from './AllSorted';
import { ChallengeTop } from './ChallengeTop';
import { FinishDay } from './FinishDay';
import { BUTTON_MARGIN } from './layout';
import { Sorting } from './Sorting';
import { useChallenge } from './useChallenge';
import { useDaily } from './useDaily';
import { usePhotosReady } from './usePhotosReady';
import { useSwipeCard } from './useSwipeCard';

// Goes back to the Today that is already open, and does not add a second one.
const openToday = () => router.dismissTo('/');

// Takes the place of the challenge, so back from the reveal goes to Today.
const openReward = () => router.replace('/reveal');

export default function ChallengeScreen() {
  const me = useMe();
  const daily = useDaily();
  // The first cards stay until the screen closes. At midnight `daily` changes to the new day, and offline
  // it can even be empty, but a challenge that was started can always be finished.
  const [opened, setOpened] = useState(daily.data);
  if (!opened && daily.data) setOpened(daily.data);

  const queries = [me, daily];
  let content = null;
  if (me.data && opened) {
    content = <Challenge userId={me.data.userId} daily={opened} />;
  } else if (queries.some((query) => query.isError || query.isPaused)) {
    // Paused means the query is waiting for internet.
    const offline = queries.some((query) => query.isPaused);
    content = (
      <View style={{ flex: 1, paddingHorizontal: BUTTON_MARGIN }}>
        <StateView
          title={offline ? "Today's cards aren't here yet." : "Today's cards didn't load."}
          message={offline ? 'Connect to the internet to get them.' : 'Your progress is saved. Go back and try again.'}
          action={{ label: 'Back to Today', onPress: openToday }}
        />
      </View>
    );
  }

  return <Screen padded={false}>{content}</Screen>;
}

function Challenge({ userId, daily: { day, cards, completed } }: { userId: string; daily: ServerDaily }) {
  const { answered, result, isFirstTime, recordGrade } = useChallenge(userId, day, cards);
  const swipe = useSwipeCard({ cardIndex: answered, nudge: isFirstTime, onGraded: recordGrade });
  usePhotosReady(cards, answered);

  useEffect(() => {
    if (completed) openToday();
  }, [completed]);
  if (completed) return null;

  const total = cards.length;
  const allSorted = answered === total && !result;
  const rarities = cards.map((card) => card.rarity);

  return (
    <>
      <ChallengeTop
        current={Math.min(answered + 1, total)}
        done={rarities.slice(0, answered)}
        total={total}
        onBack={openToday}
      />
      {allSorted ? (
        <FinishDay userId={userId} day={day} onFinished={openReward}>
          <AllSorted rarities={rarities} />
        </FinishDay>
      ) : (
        <Sorting cards={cards} answered={answered} result={result} isFirstTime={isFirstTime} swipe={swipe} />
      )}
    </>
  );
}
