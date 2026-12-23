import { useWindowDimensions, View } from 'react-native';

import type { CatalogueCard } from '@/api/types';
import { AppText } from '@/components/AppText';
import { FitText } from '@/components/FitText';
import { useCollection } from '@/features/collection/useCollection';
import { RARITIES, spacing } from '@/theme';
import { formatCardName, formatGrade, formatPrice, formatTitle } from '@/utils/format';
import { scale } from '@/utils/scale';

import { CardHero } from './CardHero';
import { Pill } from './Pill';

const LARGE_FONT = 1.3;

// Cents matter for a cheap card only, and "$4,727.44" is too wide for its column.
function shortPrice(cents: number): string {
  return cents < 100_00 ? formatPrice(cents) : `$${Math.round(cents / 100).toLocaleString('en-US')}`;
}

// `width` is the width of the page's content.
// The picture with the main facts beside it, or below it when the phone's font is large.
export function CardSummary({ card, width }: { card: CatalogueCard; width: number }) {
  const { fontScale } = useWindowDimensions();
  const collection = useCollection();
  const owned = collection.data?.cardIds.includes(card.id);

  const rarity = RARITIES[card.rarity];
  const stacked = fontScale > LARGE_FONT;
  const name = formatCardName(card.cardName);
  const setName = formatTitle(card.setName);

  const imageLeft = stacked ? 0 : width * 0.08; // The picture starts right of the back arrow.
  const imageWidth = width * 0.425;
  const gap = stacked ? spacing.lg : width * 0.066;
  const textWidth = stacked ? width : width - imageLeft - imageWidth - gap;

  return (
    <View
      style={{
        flexDirection: stacked ? 'column' : 'row',
        gap,
        paddingLeft: imageLeft,
      }}
    >
      <View style={{ alignSelf: stacked ? 'center' : 'flex-start' }}>
        <CardHero card={card} width={imageWidth} />
      </View>

      <View style={{ flex: stacked ? undefined : 1, paddingTop: stacked ? 0 : spacing.xs }}>
        <FitText variant="title" width={textWidth} accessibilityRole="header">
          {name}
        </FitText>
        <FitText width={textWidth} color="textSecondary">
          {card.year ? `${card.year} ${setName}` : setName}
        </FitText>

        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            columnGap: scale(10),
            rowGap: spacing.sm,
            marginVertical: spacing.sm,
          }}
        >
          <Pill label={formatGrade(card.grader, card.grade)} background="primary" color="textOnPrimary" />
          <Pill label={rarity.label} background={rarity.color} />
        </View>

        <AppText variant="caption" color="textSecondary">
          Est. price
        </AppText>
        <AppText variant="title">{shortPrice(card.priceCents)}</AppText>

        <AppText variant="caption" color="textSecondary">
          Population {card.population.toLocaleString('en-US')}
        </AppText>
        {owned === undefined ? null : (
          <AppText variant="caption" weight="bold" color={owned ? 'success' : 'textSecondary'}>
            {owned ? 'Owned' : 'Missing'}
          </AppText>
        )}
      </View>
    </View>
  );
}
