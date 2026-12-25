import { useMutation } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useIsOnline } from '@/api/queryClient';
import { StateView } from '@/components/StateView';
import { MARK } from '@/features/onboarding/frames';
import { usePage } from '@/features/onboarding/Page';
import { MIN_TOUCH, spacing } from '@/theme';

import { BUTTON_MARGIN } from './layout';
import { useIsPending } from './pending';
import { sendPending } from './sendPending';

type Props = { userId: string; day: string; onFinished: () => void; children: ReactNode };

// Shown after the 8th answer, with the picture in `children`. The finished day stays saved on the phone until the server answers.
export function FinishDay({ userId, day, onFinished, children }: Props) {
  const isPending = useIsPending(userId, day);
  const isFocused = useIsFocused();
  const page = usePage();
  const insets = useSafeAreaInsets();
  // 'always': without internet it fails at once and says so, instead of waiting for a connection.
  const { mutate: send, isError } = useMutation({ mutationFn: sendPending, networkMode: 'always' });

  useEffect(() => send(), [send]);

  // Looks at the saved list and not at this request, because useServerSync can be the one that sends it.
  // Only while the challenge is in front: onFinished would replace a screen that was opened above it.
  useEffect(() => {
    if (!isPending && isFocused) onFinished();
  }, [isPending, isFocused, onFinished]);

  const offline = !useIsOnline();

  if (!isError) return children;

  // It starts below the marks (see ChallengeTop), and scrolls when a large font makes it too high for the screen.
  const top = page.top + MARK.y * page.scale + MIN_TOUCH / 2 - insets.top;

  return (
    <ScrollView
      style={{ marginTop: top }}
      contentContainerStyle={{
        flexGrow: 1,
        paddingHorizontal: BUTTON_MARGIN,
        paddingVertical: spacing.lg,
      }}
    >
      <StateView
        title="Your 8 answers are safe."
        message={
          offline
            ? 'They are sent when you are back online, and you get your new card. You will not have to sort again.'
            : 'Sending them again… Your new card comes by itself. You will not have to sort again.'
        }
        // useServerSync also sends it again by itself. The button is for who does not want to wait.
        action={{ label: 'Retry', onPress: () => send() }}
      />
    </ScrollView>
  );
}
