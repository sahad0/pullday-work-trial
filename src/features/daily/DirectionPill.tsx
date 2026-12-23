import type { ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import type { Rarity } from '@/api/contract';
import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { RARITIES, radius, spacing, useTheme } from '@/theme';
import { scale } from '@/utils/scale';

import type { Grade } from './rarity';
import { strengthOf } from './swipeRules';

// Each pill sits on the side the card is going to.
const PLACES: Record<Rarity, ViewStyle> = {
  common: { left: scale(58), transform: [{ rotate: '5deg' }] },
  holo: { alignSelf: 'center' },
  rare: { right: scale(36), transform: [{ rotate: '-11deg' }] },
};

type Props = { grade: Grade; x: SharedValue<number>; y: SharedValue<number> };

// "Rare →" on the card. It gets clearer as the card moves, and is solid once letting go will count.
export function DirectionPill({ grade, x, y }: Props) {
  const theme = useTheme();
  const { rarity, arrow, pill, pillText } = grade;
  const { label } = RARITIES[rarity];
  const fadeStyle = useAnimatedStyle(() => ({ opacity: strengthOf(rarity, x.value, y.value) }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          // The arrow comes first when it points left.
          flexDirection: rarity === 'common' ? 'row-reverse' : 'row',
          alignItems: 'center',
          gap: spacing.sm,
          paddingHorizontal: scale(28),
          paddingVertical: scale(11),
          borderWidth: 2,
          borderRadius: radius.full,
          borderColor: theme.textOnPrimary,
          backgroundColor: theme[pill],
        },
        PLACES[rarity],
        fadeStyle,
      ]}
    >
      <AppText variant="subhead" color={pillText}>
        {label}
      </AppText>
      <Icon name={arrow} color={pillText} strokeWidth={2.2} />
    </Animated.View>
  );
}
