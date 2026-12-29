import { StyleSheet, View } from 'react-native';

import { BigWord } from '@/components/CardBack';
import { LateValue } from '@/components/LateValue';
import { ValueBar } from '@/components/ValueBar';
import { DrawnCard } from '@/features/daily/DrawnCard';
import { formatPrice } from '@/utils/format';
import { fitLine } from '@/utils/giantText';

import type { Prices } from './prices';

type Props = { prices?: Prices; width: number }; // no prices while they load

// The gold card on the corner of the price poster: the week with the highest price. Sizes are parts of its width.
export function BestWeek({ prices, width }: Props) {
  const title = prices?.isFlat ? 'every week' : 'best week';
  const room = width * 0.86;

  return (
    <DrawnCard width={width} back="goldStar" asPicture>
      <BigWord
        text={title}
        size={fitLine(title, width * 0.153, room)}
        left={width * 0.085}
        baseline={width * 0.245}
        color="onAccent"
      />
      <LateValue style={StyleSheet.absoluteFill} waiting={<WaitingWeek width={width} />}>
        {prices ? <WeekWords prices={prices} width={width} room={room} /> : null}
      </LateValue>
    </DrawnCard>
  );
}

type WordsProps = { prices: Prices; width: number; room: number };

function WeekWords({ prices, width, room }: WordsProps) {
  const { cents, days, high, last, isFlat } = prices;
  const price = formatPrice(cents[high]);
  const day = high === last ? 'right now' : days[high].toLowerCase();

  return (
    <>
      <BigWord
        text={price}
        size={fitLine(price, width * 0.297, room)}
        left={width * 0.068}
        baseline={width * 0.593}
        color="primary"
      />
      {isFlat ? null : (
        <BigWord
          text={day}
          size={fitLine(day, width * 0.21, room * 0.86)}
          left={width * 0.085}
          baseline={width * 0.856}
          color="onAccent"
        />
      )}
    </>
  );
}

function WaitingWeek({ width }: { width: number }) {
  const place = { position: 'absolute', left: width * 0.085 } as const;
  return (
    <View style={StyleSheet.absoluteFill}>
      <ValueBar
        width={width * 0.72}
        height={width * 0.21}
        color="accentEdge"
        style={{ ...place, top: width * 0.383 }}
      />
      <ValueBar
        width={width * 0.5}
        height={width * 0.15}
        color="accentEdge"
        style={{ ...place, top: width * 0.7 }}
      />
    </View>
  );
}
