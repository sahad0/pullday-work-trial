import { View } from 'react-native';

import type { Rarity } from '@/api/contract';
import { CARD_RATIO } from '@/components/BlankCard';
import { CardBack } from '@/components/CardBack';
import { middleAt } from '@/features/onboarding/Page';
import { MARK } from '@/features/onboarding/frames';
import { RARITIES, useTheme } from '@/theme';

const EDGE = 2;

type Props = {
  x: number; // the middle of the first one
  total: number;
  done: Rarity[]; // of the cards that are sorted
  current?: boolean; // a line around the card that is on the screen
};

// One tiny card for each card of the day. A sorted one shows its rarity.
export function Marks({ x, total, done, current = false }: Props) {
  const theme = useTheme();

  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: total }, (_, index) => {
        const skin = done[index] && RARITIES[done[index]];
        return (
          <View
            key={index}
            style={[
              middleAt(x + index * MARK.step, MARK.y, MARK.size, MARK.size / CARD_RATIO),
              { borderRadius: 2.2, backgroundColor: theme.border, boxShadow: `0px ${EDGE}px 0px ${theme[skin ? skin.edge : 'borderEdge']}` },
              current && index === done.length ? { borderWidth: 2.5, borderRadius: 3, borderColor: theme.primary } : null,
            ]}
          >
            {skin ? <CardBack width={MARK.size} variant={skin.back} /> : null}
          </View>
        );
      })}
    </View>
  );
}
