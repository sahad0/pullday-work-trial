import { StyleSheet, View } from 'react-native';

import { Sparkle } from '@/components/Shapes';
import { ValueBar } from '@/components/ValueBar';
import { formatPrice } from '@/utils/format';
import { fitLine, giantWidth } from '@/utils/giantText';

import { TiltedWord } from '../TiltedWord';
import { changeWords, type Prices } from './prices';

// All numbers are for a screen DESIGN_WIDTH wide. `room` is how wide a word can be, and `bar` how wide its bar is.
export const WORDS_LEFT = 30;
const PRICE = { size: 78, y: 294, room: 236, bar: 200 }; // beside the card on the corner
const CHANGE = { size: 62, y: 366, room: 330, bar: 230 };
const SINCE = { size: 22, y: 406, bar: 150 };
const STAR = { width: 34, gap: 12 };
const BAR_HEIGHT = 0.7; // as a part of the size of the word

// The values on the price poster: the price now, and what it did.
export function PriceWords({ prices, unit }: { prices: Prices; unit: number }) {
  const { change, since, isUp } = changeWords(prices);
  const now = formatPrice(prices.cents[prices.last]);
  const x = WORDS_LEFT * unit;
  const starRoom = isUp ? STAR.width + STAR.gap : 0;
  const changeSize = fitLine(change, CHANGE.size, CHANGE.room - starRoom) * unit;

  return (
    <View
      accessible
      accessibilityLabel={`Right now ${now}, ${change}, ${since}`}
      style={StyleSheet.absoluteFill}
    >
      <TiltedWord
        text={now}
        size={fitLine(now, PRICE.size, PRICE.room) * unit}
        x={x}
        y={PRICE.y * unit}
        color="accent"
      />
      <TiltedWord text={change} size={changeSize} x={x} y={CHANGE.y * unit} color="textOnPrimary">
        {isUp ? (
          <View
            style={{
              position: 'absolute',
              left: giantWidth(change) * changeSize + STAR.gap * unit,
              bottom: 4 * unit,
            }}
          >
            <Sparkle width={STAR.width * unit} color="accent" />
          </View>
        ) : null}
      </TiltedWord>
      <TiltedWord
        text={since}
        size={SINCE.size * unit}
        x={x}
        y={SINCE.y * unit}
        color="textOnPrimary"
      />
    </View>
  );
}

// The same three places until the prices are known.
export function WaitingWords({ unit }: { unit: number }) {
  return [PRICE, CHANGE, SINCE].map(({ size, y, bar }) => (
    <TiltedWord key={y} x={WORDS_LEFT * unit} y={y * unit}>
      <ValueBar
        width={bar * unit}
        height={size * BAR_HEIGHT * unit}
        color="violet"
        style={{ position: 'absolute', bottom: 0 }}
      />
    </TiltedWord>
  ));
}
