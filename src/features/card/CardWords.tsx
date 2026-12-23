import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { AppText } from '@/components/AppText';
import { FitText } from '@/components/FitText';
import { Icon } from '@/components/Icon';
import { RarityBadge } from '@/components/RarityBadge';
import { RARITIES, radius, spacing, useTheme } from '@/theme';
import { formatMonthDay } from '@/utils/day';
import { formatCardName } from '@/utils/format';
import { scale } from '@/utils/scale';

import type { KnownCard } from './useCard';

const MARK = scale(18);
const ROW = { flexDirection: 'row', alignItems: 'center', gap: scale(6) } as const;

type Props = {
  card: KnownCard;
  owned?: boolean; // undefined: not known
  acquiredDay?: string;
  width: number;
};

// The name, then one line with the rarity and if the user has the card.
export function CardWords({ card, owned, acquiredDay, width }: Props) {
  const rarity = RARITIES[card.rarity].label;
  const since = acquiredDay ? ` since ${formatMonthDay(acquiredDay)}` : '';
  const status = owned ? `In your binder${since}` : 'Not in your binder yet';

  return (
    <View>
      <FitText variant="display" width={width} maxLines={2} accessibilityRole="header">
        {formatCardName(card.cardName)}
      </FitText>
      <View accessible accessibilityLabel={owned === undefined ? rarity : `${rarity}. ${status}`}>
        {/* With a large font the second part goes below the first. */}
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            columnGap: spacing.md,
            rowGap: spacing.xs,
            marginTop: scale(4),
          }}
        >
          <RarityBadge rarity={card.rarity} owned={owned !== false} />
          {owned === undefined ? null : (
            <View style={[ROW, { flexShrink: 1 }]}>
              <OwnedMark owned={owned} />
              <AppText variant="label" style={{ flexShrink: 1 }}>
                {status}
              </AppText>
            </View>
          )}
        </View>
      </View>
      {owned === false ? (
        <AppText variant="label" weight="medium" color="textSecondary">
          Win it in a daily pull.
        </AppText>
      ) : null}
    </View>
  );
}

// A dark disc with a check, or an empty dashed ring.
function OwnedMark({ owned }: { owned: boolean }) {
  const theme = useTheme();

  if (!owned) {
    // Drawn, because Android makes a dashed border of a small circle uneven.
    return (
      <Svg width={MARK} height={MARK} viewBox="0 0 18 18">
        <Circle cx={9} cy={9} r={7.6} stroke={theme.textPrimary} strokeWidth={2} strokeDasharray="3 2.97" fill="none" />
      </Svg>
    );
  }
  return (
    <View
      style={{
        width: MARK,
        height: MARK,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.full,
        backgroundColor: theme.textPrimary,
      }}
    >
      <Icon name="check" size={12} strokeWidth={3.5} color="textOnPrimary" />
    </View>
  );
}
