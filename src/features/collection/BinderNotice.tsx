import { View } from 'react-native';

import { ErrorPill } from '@/components/ErrorPill';
import { spacing } from '@/theme';

export function BinderNotice() {
  return (
    <View style={{ marginTop: spacing.md }}>
      <ErrorPill message="Could not refresh. These are your saved cards. Pull down to try again." />
    </View>
  );
}
