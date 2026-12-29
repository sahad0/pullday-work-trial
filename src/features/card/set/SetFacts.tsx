import { View } from 'react-native';

import type { ServerCard } from '@/api/types';
import { AppText } from '@/components/AppText';
import { formatShortDay } from '@/utils/day';
import { formatSetName, formatVariety } from '@/utils/format';

type Props = {
  card: Pick<ServerCard, 'setName' | 'cardNumber' | 'variety' | 'year'>;
  acquiredDay?: string;
  unit: number;
};

// What is printed on the card, and the day it was won. A fact the card does not have is left out.
export function SetFacts({ card, acquiredDay, unit }: Props) {
  const facts = [
    { label: 'Number', value: card.cardNumber },
    { label: 'Version', value: card.variety && formatVariety(card.variety) },
    { label: 'Year', value: card.year },
    { label: 'Won', value: acquiredDay && formatShortDay(acquiredDay) },
  ];

  return (
    <View style={{ gap: 12 * unit, marginTop: 12 * unit, marginHorizontal: 30 * unit }}>
      <Fact label="Set" value={formatSetName(card.setName)} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 22 * unit, rowGap: 12 }}>
        {facts.map(({ label, value }) =>
          value ? <Fact key={label} label={label} value={String(value)} /> : null,
        )}
      </View>
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View accessible accessibilityLabel={`${label}, ${value}`}>
      <AppText variant="label" weight="medium" color="textFaded">
        {label}
      </AppText>
      <AppText weight="bold">{value}</AppText>
    </View>
  );
}
