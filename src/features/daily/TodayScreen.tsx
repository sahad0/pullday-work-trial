import { View } from 'react-native';

import { ApiError } from '@/api/errors';
import { StateView } from '@/components/StateView';
import { useMe } from '@/features/auth/useMe';
import { useCollection } from '@/features/collection/useCollection';

import { BUTTON_MARGIN } from './layout';
import { TodayContent } from './TodayContent';
import { TodayHeader } from './TodayHeader';
import { TodayLayout } from './TodayLayout';
import { TodayLoading } from './TodayLoading';
import { useDaily } from './useDaily';

export default function TodayScreen() {
  const me = useMe();
  const daily = useDaily();
  const collection = useCollection();
  const queries = [me, daily, collection];

  const reload = () => Promise.all(queries.map((query) => query.refetch()));

  // Loaded data stays on screen even when a later refresh fails.
  if (me.data && daily.data && collection.data) {
    return <TodayContent me={me.data} daily={daily.data} collection={collection.data} onRefresh={reload} />;
  }

  // Paused means the query is waiting for internet.
  if (queries.some((query) => query.isError || query.isPaused)) {
    const offline = queries.some(
      ({ isPaused, error }) => isPaused || (error instanceof ApiError && error.code === 'network'),
    );
    return (
      <TodayLayout
        button={{ label: 'Retry', onPress: reload, loading: queries.some((query) => query.isFetching) }}
        onRefresh={reload}
      >
        <TodayHeader />
        <View style={{ flex: 1, paddingHorizontal: BUTTON_MARGIN }}>
          <StateView
            title={offline ? "Today's pull isn't loaded yet." : "Today's pull didn't load."}
            message={offline ? "Connect to the internet to get today's cards." : 'Something went wrong. Try again.'}
          />
        </View>
      </TodayLayout>
    );
  }

  return <TodayLoading />;
}
