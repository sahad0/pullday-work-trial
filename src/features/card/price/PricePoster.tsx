import { lazy, Suspense, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ServerCard } from '@/api/types';
import { LateValue } from '@/components/LateValue';
import { ValueBar } from '@/components/ValueBar';

import type { CardLayout } from '../cardLayout';
import { Section } from '../Section';
import { TiltedWord } from '../TiltedWord';
import { BestWeek } from './BestWeek';
import { PLOT } from './chartLayout';
import { PriceWords, WaitingWords, WORDS_LEFT } from './PriceWords';
import { readPrices } from './prices';

// Skia takes about 20 MB of memory, so it loads with the first chart and not when the app starts.
const PriceChart = lazy(async () => ({ default: (await import('./PriceChart')).PriceChart }));

// `history`: undefined while it loads.
type Props = { history?: ServerCard['priceHistory']; layout: CardLayout };

// The violet poster: the price now and what it did since the first week as giant words, then the chart. The words
// always say "now", also while the finger is on an earlier week. All numbers are for a screen DESIGN_WIDTH wide.
export function PricePoster({ history, layout }: Props) {
  const { unit } = layout;
  const prices = useMemo(() => history && readPrices(history), [history]);
  const waitingChart = (
    <ValueBar
      width={PLOT.width * unit}
      height={PLOT.height * unit}
      color="violet"
      style={{ position: 'absolute', left: PLOT.left * unit, top: PLOT.top * unit }}
    />
  );

  return (
    <Section
      color="violet"
      edge={103 * unit}
      up={0}
      testID="price-poster"
      style={{ height: 846 * unit }}
    >
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <TiltedWord
          text="right now"
          size={29 * unit}
          x={WORDS_LEFT * unit}
          y={212 * unit}
          color="textOnPrimary"
        />
        <LateValue style={StyleSheet.absoluteFill} waiting={<WaitingWords unit={unit} />}>
          {prices ? <PriceWords prices={prices} unit={unit} /> : null}
        </LateValue>
      </View>
      <View style={{ position: 'absolute', left: 275 * unit, top: 22 * unit }} pointerEvents="none">
        <BestWeek prices={prices} width={118 * unit} />
      </View>
      {prices ? (
        <Suspense fallback={waitingChart}>
          <PriceChart prices={prices} width={layout.screenWidth} fontScale={layout.fontScale} />
        </Suspense>
      ) : (
        waitingChart
      )}
    </Section>
  );
}
