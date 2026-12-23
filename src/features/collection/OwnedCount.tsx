import { View } from 'react-native';

import { AppText } from '@/components/AppText';
import { radius, spacing, useTheme } from '@/theme';
import { scale } from '@/utils/scale';

const BAR_HEIGHT = 8;
const formatCount = (count: number) => count.toLocaleString('en-US');

type Props = { owned?: number; total?: number }; // undefined until the server answers

export function OwnedCount({ owned, total }: Props) {
  const theme = useTheme();
  const loaded = owned !== undefined && total !== undefined;
  const percent = loaded && total > 0 ? Math.round((owned / total) * 100) : 0;

  return (
    <View
      accessible
      accessibilityLabel={
        loaded ? `${owned} of ${total} cards collected, ${percent} percent` : 'Loading your collection'
      }
      style={{ gap: scale(6) }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: spacing.sm }}>
        <AppText
          testID="collection-owned-count"
          variant="display"
          color="primary"
          style={{ fontSize: scale(50), letterSpacing: 1 }} // A little larger than the title above it.
        >
          {loaded ? formatCount(owned) : '–'}
        </AppText>
        <AppText color="textSecondary" style={{ flexGrow: 1 }}>
          {loaded ? `of ${formatCount(total)} collected` : 'collected'}
        </AppText>
        <AppText weight="bold" color="primary">
          {loaded ? `${percent}%` : ' '}
        </AppText>
      </View>
      <View
        style={{
          height: BAR_HEIGHT,
          overflow: 'hidden',
          borderRadius: radius.full,
          backgroundColor: theme.border,
        }}
      >
        <View
          style={{
            width: `${percent}%`,
            minWidth: owned ? BAR_HEIGHT : 0, // One card is under 1%, but it should show.
            height: BAR_HEIGHT,
            borderRadius: radius.full,
            backgroundColor: theme.primary,
          }}
        />
      </View>
    </View>
  );
}
