import { ActivityIndicator, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ErrorPill } from '@/components/ErrorPill';
import { spacing, useTheme } from '@/theme';

type Props = { offline: boolean; loading: boolean; failed: boolean; onLoadMore: () => void };

// Below the last loaded card, while the server has more.
export function BinderFooter({ offline, loading, failed, onLoadMore }: Props) {
  const theme = useTheme();

  let content = <Button label="Show more" variant="secondary" onPress={onLoadMore} />;
  if (offline) {
    content = (
      <AppText color="textSecondary" align="center" accessibilityLiveRegion="polite">
        You're offline. More cards load when you're back online.
      </AppText>
    );
  } else if (loading) {
    content = <ActivityIndicator color={theme.primary} accessibilityLabel="Loading more cards" />;
  } else if (failed) {
    content = (
      <>
        <ErrorPill message="Couldn't load more cards." />
        <Button label="Retry" variant="secondary" onPress={onLoadMore} />
      </>
    );
  }

  return <View style={{ gap: spacing.md, padding: spacing.lg }}>{content}</View>;
}
