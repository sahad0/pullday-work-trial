import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { StateView } from '@/components/StateView';
import { BackToToday, openToday } from '@/features/daily/BackToToday';

import { RevealPage } from './RevealPage';
import { useBeat } from './useBeat';
import { useReward, type Reward } from './useReward';

// The tabs are already open below this screen. dismissTo goes back to them and closes the reveal.
const openBinder = () => router.dismissTo('/collection');

// The route. It shows the celebration, or goes back when no card is waiting.
export default function RevealScreen() {
  const state = useReward();

  if (state.status === 'won') return <Celebration reward={state.reward} />;
  if (state.status === 'nothing') return <BackToToday />;

  return (
    <Screen>
      <StateView
        title="You own every card."
        message="There is no new card left to win. Your streak still counts."
        action={{ label: 'View my binder', onPress: openBinder }}
      />
    </Screen>
  );
}

// The celebration. It remembers the beat.
function Celebration({ reward }: { reward: Reward }) {
  const { beat, finish } = useBeat(reward.userId, reward.day);

  return (
    <Screen padded={false}>
      <View testID="reveal-placeholder" style={StyleSheet.absoluteFill}>
        <RevealPage reward={reward} beat={beat} onFinish={finish} onDone={openToday} />
      </View>
    </Screen>
  );
}
