import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import type { ServerDaily } from '@/api/types';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { useMe } from '@/features/auth/useMe';
import { loadUnrevealed } from '@/features/reveal/unrevealed';
import { useToday } from '@/utils/today';

import { AllSorted } from './AllSorted';
import { BackToToday, openToday } from './BackToToday';
import { ChallengeLoading } from './ChallengeLoading';
import { ChallengeTop } from './ChallengeTop';
import { FinishDay } from './FinishDay';
import { isTooOld } from './cardsDay';
import { BUTTON_MARGIN } from './layout';
import { readPending } from './pending';
import { Sorting } from './Sorting';
import { useChallenge } from './useChallenge';
import { useDaily } from './useDaily';
import { useSwipeCard } from './useSwipeCard';

// Takes the place of the challenge, so back from the reveal goes to Today.
const openReward = () => router.replace('/reveal');

// The route. A finished day goes first: it is sent and its card is revealed before a next challenge can start.
// So the phone never has two cards to reveal. Asked once, because this challenge itself becomes a finished day.
export default function ChallengeScreen() {
  const { data: me } = useMe();
  const [mustWait] = useState(
    () => me && (readPending(me.userId).length > 0 || loadUnrevealed(me.userId)),
  );

  return mustWait ? <BackToToday /> : <OpenChallenge />;
}

function OpenChallenge() {
  const me = useMe();
  const daily = useDaily();
  // The first cards stay until the screen closes. At midnight `daily` changes to the new day, and offline
  // it is empty, but an open challenge can still be finished on the day after its cards. Not later: see Challenge.
  const [opened, setOpened] = useState(daily.data);
  if (!opened && daily.data) setOpened(daily.data);

  const queries = [me, daily];
  let content = <ChallengeLoading onBack={openToday} />;
  if (me.data && opened) {
    content = <Challenge userId={me.data.userId} daily={opened} />;
  } else if (queries.some((query) => query.isError || query.isPaused)) {
    // Paused means the query is waiting for internet.
    const offline = queries.some((query) => query.isPaused);
    content = (
      <View style={{ flex: 1, paddingHorizontal: BUTTON_MARGIN }}>
        <StateView
          title={offline ? "Today's cards aren't here yet." : "Today's cards didn't load."}
          message={
            offline
              ? 'Connect to the internet to get them.'
              : 'Your progress is saved. Go back and try again.'
          }
          action={{ label: 'Back to Today', onPress: openToday }}
        />
      </View>
    );
  }

  return <Screen padded={false}>{content}</Screen>;
}

function Challenge({
  userId,
  daily: { day, cards, completed },
}: {
  userId: string;
  daily: ServerDaily;
}) {
  const { answered, result, isFirstTime, undoWindow, ...challenge } = useChallenge(
    userId,
    day,
    cards,
  );
  const total = cards.length;
  const swipe = useSwipeCard({
    cardIndex: answered,
    total,
    nudge: isFirstTime,
    canUndo: undoWindow.canUndo,
    saveGrade: challenge.saveGrade,
    saveUndo: challenge.saveUndo,
    onGraded: challenge.recordGrade,
    onUndone: challenge.recordUndo,
  });

  // The server would refuse these cards, so they are closed. useToday also looks when the app is opened again.
  // Not after the last card: that finished day is already saved with its own day, and only has to be sent.
  const isClosed = isTooOld(day, useToday()) && answered < total;
  const mustLeave = completed || isClosed;

  useEffect(() => {
    // The swipes stay saved under the day of these cards. If only the phone's clock was wrong, they still count.
    if (mustLeave) openToday();
  }, [mustLeave]);
  if (mustLeave) return null;

  const allSorted = answered === total && !result;
  const rarities = cards.map((card) => card.rarity);

  return (
    <>
      <ChallengeTop done={rarities.slice(0, answered)} total={total} onBack={openToday} />
      {allSorted ? (
        <FinishDay userId={userId} day={day} onFinished={openReward}>
          <AllSorted rarities={rarities} />
        </FinishDay>
      ) : (
        <Sorting
          cards={cards}
          answered={answered}
          result={result}
          isFirstTime={isFirstTime}
          undoWindow={undoWindow}
          swipe={swipe}
        />
      )}
    </>
  );
}
