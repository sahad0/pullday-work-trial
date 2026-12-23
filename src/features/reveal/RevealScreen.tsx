import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect } from 'react';

import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';

import { RevealScene } from './RevealScene';
import { useBeat } from './useBeat';
import { useReward, type Reward } from './useReward';

// The tabs are already open below this screen. dismissTo goes back to them and closes the reveal.
const openBinder = () => router.dismissTo('/collection');
const openToday = () => router.dismissTo('/');

// The route. It shows the celebration, or says why there is no card to celebrate.
export default function RevealScreen() {
  const state = useReward();

  if (state.status === 'won') return <Celebration reward={state.reward} onAdded={openBinder} />;
  if (state.status === 'notFinished') return <BackToToday />;

  return (
    <Screen>
      {state.status === 'loading' ? (
        <StateView title="Your pull is on its way." message="Getting your card ready." />
      ) : null}
      {state.status === 'failed' ? (
        <StateView
          title="Your card didn't load."
          message="Nothing is lost. Check your internet and try again."
          action={{ label: 'Retry', onPress: state.retry, loading: state.retrying }}
        />
      ) : null}
      {state.status === 'ownsEverything' ? (
        <StateView
          title="You own every card."
          message="There is no new card left to win. Your streak still counts."
          action={{ label: 'View my binder', onPress: openBinder }}
        />
      ) : null}
    </Screen>
  );
}

function BackToToday() {
  useEffect(openToday, []);
  return null;
}

type CelebrationProps = { reward: Reward; onAdded: () => void };

// The celebration. It remembers the beat, and gets the large picture ready.
function Celebration({ reward, onAdded }: CelebrationProps) {
  const { userId, day, card } = reward;
  const { beat, finish } = useBeat(userId, day);

  useEffect(() => {
    if (card.largeUrl) Image.prefetch(card.largeUrl);
  }, [card.largeUrl]);

  return (
    <Screen padded={false}>
      <RevealScene reward={reward} beat={beat} onFinish={finish} onAdded={onAdded} />
    </Screen>
  );
}
