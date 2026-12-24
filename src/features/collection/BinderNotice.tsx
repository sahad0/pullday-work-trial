import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { ErrorPill } from '@/components/ErrorPill';
import { spacing } from '@/theme';

// Above cards that can be old. Being offline is not an error, so that is a quiet line.
export function BinderNotice({ offline }: { offline: boolean }) {
  return (
    <View style={{ marginTop: spacing.md }}>
      {offline ? (
        <AppText testID="binder-offline" color="textSecondary" accessibilityLiveRegion="polite">
          You're offline. Showing what was saved.
        </AppText>
      ) : (
        <ErrorPill message="Could not refresh. These are your saved cards. Pull down to try again." />
      )}
    </View>
  );
}
