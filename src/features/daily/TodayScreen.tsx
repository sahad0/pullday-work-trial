import { onlineManager } from '@tanstack/react-query';
import { View } from 'react-native';

import { ApiError } from '@/api/errors';
import { StateView } from '@/components/StateView';
import { useMe } from '@/features/auth/useMe';
import { useCollection } from '@/features/collection/useCollection';
import { useUnrevealed } from '@/features/reveal/unrevealed';

import { BUTTON_MARGIN } from './layout';
import { LandingProvider } from './landing';
import { usePendingCount } from './pending';
import { TodayContent } from './TodayContent';
import { TodayHeader } from './TodayHeader';
import { TodayLayout } from './TodayLayout';
import { TodayLoading } from './TodayLoading';
import { useDaily } from './useDaily';
import { useLandingState } from './useLandingState';

export default function TodayScreen() {
  const me = useMe();
  const daily = useDaily();
  const collection = useCollection();
  const queries = [me, daily]; // The screen can open without the collection.

  const reload = async () => {
    // Offline a request waits for the internet, and the refresh spinner would wait with it.
    if (!onlineManager.isOnline()) return;
    await Promise.all([...queries, collection].map((query) => query.refetch()));
  };

  // A finished day that is not sent, or its card that is not revealed, needs no cards of today.
  const userId = me.data?.userId ?? '';
  const isUnsent = usePendingCount(userId) > 0;
  const isUnrevealed = useUnrevealed(userId) !== undefined;
  const loaded = me.data !== undefined && (daily.data !== undefined || isUnsent || isUnrevealed);
  // Paused means the query is waiting for internet.
  const failed = !loaded && queries.some((query) => query.isError || query.isPaused);
  const landing = useLandingState(loaded, failed);

  // Loaded data stays on screen even when a later refresh fails.
  if (me.data && loaded) {
    return (
      <LandingProvider value={landing}>
        <TodayContent
          me={me.data}
          daily={daily.data}
          collection={collection.data}
          onRefresh={reload}
        />
      </LandingProvider>
    );
  }

  if (failed) {
    const offline = queries.some(
      ({ isPaused, error }) => isPaused || (error instanceof ApiError && error.code === 'network'),
    );
    return (
      <TodayLayout
        button={{
          label: 'Retry',
          onPress: reload,
          loading: queries.some((query) => query.isFetching),
        }}
        onRefresh={reload}
      >
        <TodayHeader />
        <View style={{ flex: 1, paddingHorizontal: BUTTON_MARGIN }}>
          <StateView
            title={offline ? "Today's pull isn't loaded yet." : "Today's pull didn't load."}
            message={
              offline
                ? "Connect to the internet to get today's cards."
                : 'Something went wrong. Try again.'
            }
          />
        </View>
      </TodayLayout>
    );
  }

  return (
    <LandingProvider value={landing}>
      <TodayLoading me={landing.landed ? me.data : undefined} />
    </LandingProvider>
  );
}
