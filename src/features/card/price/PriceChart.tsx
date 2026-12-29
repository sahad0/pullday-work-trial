import { Canvas, type SkTypeface } from '@shopify/react-native-skia';
import { memo, useMemo, useState } from 'react';
import { StyleSheet, View, type AccessibilityActionEvent } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';

import { chartLayout, type ChartLayout } from './chartLayout';
import { useChartTypeface } from './chartFont';
import { GoldCard } from './GoldCard';
import { Pole } from './Pole';
import { spokenPrices, weekWords, type Prices } from './prices';
import { StillChart } from './StillChart';
import { useScrub, type Scrub } from './useScrub';

type Props = { prices: Prices; width: number; fontScale: number };

// The price chart. The whole area takes the finger, from the gold card down to the months.
export function PriceChart({ prices, width, fontScale }: Props) {
  const chart = useMemo(() => chartLayout(prices, width, fontScale), [prices, width, fontScale]);
  const typeface = useChartTypeface();
  const { gesture, move, place, open, waiting } = useScrub(chart);
  const [spokenWeek, setSpokenWeek] = useState(prices.last); // Only a screen reader changes it.
  const { title, price, compared } = weekWords(prices, spokenWeek);

  const onAccessibilityAction = ({ nativeEvent }: AccessibilityActionEvent) =>
    setSpokenWeek(move(nativeEvent.actionName === 'increment' ? 1 : -1));

  return (
    <GestureDetector gesture={gesture}>
      <View
        testID="price-chart"
        collapsable={false}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={spokenPrices(prices)}
        accessibilityValue={{
          text:
            spokenWeek === prices.last ? `right now, ${price}` : `${title}, ${price}, ${compared}`,
        }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={onAccessibilityAction}
        style={{ position: 'absolute', left: 0, top: chart.top, width, height: chart.height }}
      >
        {typeface ? (
          <ChartPicture
            chart={chart}
            prices={prices}
            typeface={typeface}
            place={place}
            open={open}
            waiting={waiting}
          />
        ) : null}
      </View>
    </GestureDetector>
  );
}

type PictureProps = Scrub & { chart: ChartLayout; prices: Prices; typeface: SkTypeface };

// Everything on one canvas, from back to front.
const ChartPicture = memo(function ChartPicture(props: PictureProps) {
  const { chart, prices, typeface, place, open, waiting } = props;
  return (
    <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
      <Pole chart={chart} place={place} open={open} />
      <StillChart chart={chart} prices={prices} typeface={typeface} />
      <GoldCard
        chart={chart}
        prices={prices}
        typeface={typeface}
        place={place}
        open={open}
        waiting={waiting}
      />
    </Canvas>
  );
});
