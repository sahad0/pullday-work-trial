import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Flame } from '@/components/Flame';
import { spacing } from '@/theme';
import { scale } from '@/utils/scale';

// The small streak in a header, used when the big one is not on the screen.
export function StreakBadge({ streak }: { streak: number }) {
  return (
    <View
      accessible
      accessibilityLabel={`${streak} day streak`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}
    >
      <Flame lit={false} size={scale(38)} />
      <View>
        <AppText variant="title" color="primary" style={{ marginBottom: -spacing.sm }}>
          {streak}
        </AppText>
        <AppText variant="label">day streak</AppText>
      </View>
    </View>
  );
}
