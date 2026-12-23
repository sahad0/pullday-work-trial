import { onlineManager } from '@tanstack/react-query';
import { useEffect } from 'react';
import { View } from 'react-native';

import { ApiError } from '@/api/errors';
import { StateView } from '@/components/StateView';

import { BUTTON_MARGIN } from './layout';
import { useCompleteDaily } from './useDaily';

type Props = { userId: string; day: string; onFinished: () => void };

// Shown after the 8th answer. The answers stay saved on the phone until the server has them.
export function FinishDay({ userId, day, onFinished }: Props) {
  const { mutate, isError, error } = useCompleteDaily(userId, day);
  const finish = () => mutate(undefined, { onSuccess: onFinished });

  // Sends when it opens, and again when the internet comes back.
  useEffect(() => {
    finish();
    return onlineManager.subscribe((online) => {
      if (online) finish();
    });
  }, []);

  const offline = error instanceof ApiError && error.code === 'network';

  return (
    <View style={{ flex: 1, paddingHorizontal: BUTTON_MARGIN }}>
      {isError ? (
        <StateView
          title="Your 8 answers are safe."
          message={
            offline
              ? 'Connect to the internet to get your new card. You will not have to sort again.'
              : 'We could not finish your day yet. Try again. You will not have to sort again.'
          }
          action={{ label: 'Retry', onPress: finish }}
        />
      ) : (
        <StateView title="All 8 sorted!" message="Getting your new card." />
      )}
    </View>
  );
}
