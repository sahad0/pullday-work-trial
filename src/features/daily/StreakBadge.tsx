import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Flame } from '@/components/Flame';
import { spacing, typography } from '@/theme';
import { formatCount } from '@/utils/format';
import { fitLine } from '@/utils/giantText';
import { scale } from '@/utils/scale';

import { StreakButton, type StreakProps } from './StreakButton';

const LABEL_WIDTH = scale(72);

// The small streak in a header, used when the big one is not on the screen.
export function StreakBadge({ streak, best, week }: StreakProps & { streak: number }) {
  const text = formatCount(streak);
  // Not wider than its label, so a long number does not push the badge below the title.
  const fontSize = fitLine(text, typography.title.fontSize, LABEL_WIDTH);

  return (
    <StreakButton
      streak={streak}
      best={best}
      week={week}
      style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}
    >
      <Flame lit={false} size={scale(38)} />
      <View>
        <AppText variant="title" color="primary" style={{ fontSize, marginBottom: -spacing.sm }}>
          {text}
        </AppText>
        <AppText variant="label">day streak</AppText>
      </View>
    </StreakButton>
  );
}
