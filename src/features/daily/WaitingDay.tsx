import { useNetInfo } from '@react-native-community/netinfo';
import { useMutation } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { ApiError } from '@/api/errors';
import { spacing } from '@/theme';

import { Headline } from './Headline';
import { HeroCards } from './HeroCards';
import { sendPending } from './sendPending';
import { TodayLayout } from './TodayLayout';

type Props = { top: ReactNode; onRefresh: () => Promise<unknown> };

// All cards are sorted, and the server does not have the finished day yet. When it does, the saved list
// changes and Today shows the next state by itself.
export function WaitingDay({ top, onRefresh }: Props) {
  // 'always': without internet it fails at once, instead of waiting for a connection.
  const { mutate: send, isPending: isSending, error } = useMutation({ mutationFn: sendPending, networkMode: 'always' });
  const { isConnected } = useNetInfo();
  const offline = isConnected === false || (error instanceof ApiError && error.code === 'network');

  return (
    <TodayLayout button={{ label: 'Try again', onPress: () => send(), loading: isSending }} onRefresh={onRefresh}>
      {top}
      <Headline
        title="All 8 sorted."
        text={
          offline
            ? "Saved on this phone. Your card arrives when you're back online."
            : 'Saved on this phone. We could not finish your day yet.'
        }
      />
      {/* The text has two lines here, so the rays of the art need some space below it. */}
      <View style={{ flex: 1, marginTop: spacing.xl }}>
        <HeroCards />
      </View>
    </TodayLayout>
  );
}
