import { View } from 'react-native';

import type { ServerCardPage } from '@/api/types';
import { CARD_RATIO } from '@/components/BlankCard';
import { FramedPhoto } from '@/components/FramedPhoto';
import { ThickCard } from '@/components/ThickCard';
import { RARITIES } from '@/theme';

import { copyCards } from './copies';

// For a screen DESIGN_WIDTH wide. `gap` is between two rows. Four large cards fit in a row, or seven small ones.
const LARGE = { width: 78, columns: 4, gap: 15 };
const SMALL = { width: 42, columns: 7, gap: 11 };
const ROOM = 352;
const TILTS = [-2, 1.5, -1, 2, 1.5, -2, 2, -1.5]; // in degrees
const REST_OPACITY = 0.35;

type Props = { card: ServerCardPage; owned?: boolean; unit: number };

// One small card for every copy, or for every 10, 100 or 1,000 of them. The first one is the card of the user.
// Plain views that never move: decoration, because the number above them says the same.
export function CopyGrid({ card, owned, unit }: Props) {
  const { each, whole, hasRest } = copyCards(card.population);
  const { width, columns, gap } = each === 1 ? LARGE : SMALL;
  const between = (ROOM - width * columns) / (columns - 1);
  const isMine = (index: number) => owned === true && each === 1 && index === 0;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        // A little less than the exact space, so rounding never pushes the last card to the next row.
        columnGap: (between - 0.2) * unit,
        rowGap: gap * unit,
        marginTop: 18 * unit,
      }}
    >
      {Array.from({ length: whole + (hasRest ? 1 : 0) }, (_, index) => (
        <View
          key={index}
          style={{
            width: width * unit,
            height: (width / CARD_RATIO) * unit,
            opacity: index === whole ? REST_OPACITY : 1,
            transform: [{ rotate: `${TILTS[index % TILTS.length]}deg` }],
          }}
        >
          {isMine(index) ? (
            <FramedPhoto card={card} owned width={width * unit} />
          ) : (
            <ThickCard width={width * unit} back={RARITIES[card.rarity].back} shadow={false} />
          )}
        </View>
      ))}
    </View>
  );
}
