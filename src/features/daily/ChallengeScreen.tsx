import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ServerDaily } from '@/api/types';
import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { useMe } from '@/features/auth/useMe';
import { useTheme } from '@/theme';

import { CardStage } from './CardStage';
import { ChallengeHeader } from './ChallengeHeader';
import { FinishDay } from './FinishDay';
import { GradeButtons } from './GradeButtons';
import { BUTTON_MARGIN } from './layout';
import { Question } from './Question';
import { useChallenge } from './useChallenge';
import { useDaily } from './useDaily';
import { useSwipeCard } from './useSwipeCard';

// Goes back to the Today that is already open, and does not add a second one.
const openToday = () => router.dismissTo('/');

// Takes the place of the challenge, so back from the reveal goes to Today.
const openReward = () => router.replace('/reveal');

export default function ChallengeScreen() {
  const theme = useTheme();
  const me = useMe();
  const daily = useDaily();

  let content = null;
  if (me.data && daily.data) {
    content = <Challenge userId={me.data.userId} daily={daily.data} />;
  } else if (me.isError || daily.isError) {
    content = (
      <View style={{ flex: 1, paddingHorizontal: BUTTON_MARGIN }}>
        <StateView
          title="Today's cards didn't load."
          message="Your progress is saved. Go back and try again."
          action={{ label: 'Back to Today', onPress: openToday }}
        />
      </View>
    );
  }

  return (
    <Screen padded={false}>
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundImage: `linear-gradient(${theme.background} 52%, ${theme.glow} 78%)` },
        ]}
      />
      {content}
    </Screen>
  );
}

function Challenge({ userId, daily }: { userId: string; daily: ServerDaily }) {
  // Kept from the moment the screen opens, so a refresh after midnight cannot swap the cards.
  const [{ day, cards, completed }] = useState(daily);
  const { answered, result, isFirstTime, recordGrade } = useChallenge(userId, day, cards);
  const swipe = useSwipeCard({ cardIndex: answered, nudge: isFirstTime, onGraded: recordGrade });

  useEffect(() => {
    if (completed) openToday();
  }, [completed]);
  if (completed) return null;

  const total = cards.length;
  const current = result ? answered : answered + 1;
  const allSorted = answered === total && !result;

  return (
    <>
      <ChallengeHeader current={Math.min(current, total)} done={answered} total={total} onBack={openToday} />
      {allSorted ? (
        <FinishDay userId={userId} day={day} onFinished={openReward} />
      ) : (
        <>
          <Question />
          <CardStage
            card={cards[answered]}
            nextCard={cards[answered + 1]}
            result={result}
            isFirstTime={isFirstTime}
            swipe={swipe}
          />
          <GradeButtons x={swipe.x} y={swipe.y} disabled={result !== null} onGrade={swipe.grade} />
        </>
      )}
    </>
  );
}
