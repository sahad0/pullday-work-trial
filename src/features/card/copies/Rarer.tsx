import { View } from 'react-native';

import type { ServerCardPage } from '@/api/types';
import { AppText } from '@/components/AppText';
import { CARD_RATIO } from '@/components/BlankCard';
import { CORNER } from '@/components/CardBack';
import { ThickCard } from '@/components/ThickCard';
import { useTheme } from '@/theme';
import { formatCount } from '@/utils/format';

import { rarerPercent } from './copies';

const PLACES = 10;
const WIDTH = 24; // of a place, for a screen DESIGN_WIDTH wide

type Props = { compared: NonNullable<ServerCardPage['compared']>; unit: number };

// "Rarer than 91% of all cards", with this card in the first of ten places. Each place is a tenth of all cards.
export function Rarer({ compared, unit }: Props) {
  const theme = useTheme();
  const percent = rarerPercent(compared);
  if (percent === undefined) return null;

  const mine = Math.floor((100 - percent) / PLACES);
  const place = {
    width: WIDTH * unit,
    height: (WIDTH / CARD_RATIO) * unit,
  };

  return (
    <View accessible style={{ marginTop: 34 * unit }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {Array.from({ length: PLACES }, (_, index) =>
          index === mine ? (
            <View
              key={index}
              style={[place, { marginTop: -6 * unit, transform: [{ rotate: '-5deg' }] }]}
            >
              <ThickCard width={place.width} back="gold" shadow={false} />
            </View>
          ) : (
            <View
              key={index}
              style={[
                place,
                {
                  borderRadius: place.width * CORNER,
                  borderBottomWidth: 2 * unit,
                  borderColor: theme.borderEdge,
                  backgroundColor: theme.border,
                },
              ]}
            />
          ),
        )}
      </View>
      <AppText variant="subhead" style={{ marginTop: 14 * unit }}>
        {`Rarer than ${percent}% of all cards`}
      </AppText>
      <AppText color="textSecondary">{`of the ${formatCount(compared.cards)} in Pullday`}</AppText>
    </View>
  );
}
