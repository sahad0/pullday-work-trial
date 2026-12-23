import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import type { Card } from '@/api/contract';
import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { spacing, useTheme } from '@/theme';
import { formatPrice } from '@/utils/format';
import { scale } from '@/utils/scale';

const HEIGHT = scale(70);
const TOP = 6; // Room for the dot.
const FLOOR = scale(12); // The coloured area goes on below the lowest price.

type Props = { history: Card['priceHistory']; width: number };

export function PriceChart({ history, width }: Props) {
  const theme = useTheme();
  if (history.length < 2) return <AppText color="textSecondary">No price history yet.</AppText>;

  const first = history[0];
  const last = history[history.length - 1];
  const percent = Math.round((last.priceCents / first.priceCents - 1) * 100);
  const change = percent < 0 ? `−${-percent}%` : `+${percent}%`;
  const changeColor = percent < 0 ? 'danger' : 'success';

  const prices = history.map((week) => week.priceCents);
  const lowest = Math.min(...prices);
  const range = Math.max(...prices) - lowest || 1; // Not 0, when every price is the same.
  const points = prices.map((price, index) => ({
    x: 1 + (index / (prices.length - 1)) * (width - TOP - 1),
    y: TOP + (1 - (price - lowest) / range) * (HEIGHT - TOP - FLOOR),
  }));
  const line = `M${points.map(({ x, y }) => `${x} ${y}`).join('L')}`;
  const end = points[points.length - 1];

  return (
    <View
      accessible
      accessibilityLabel={`Price over ${history.length} weeks: from ${formatPrice(first.priceCents)} to ${formatPrice(last.priceCents)}, ${change}`}
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <AppText variant="label">{history.length}-Week Price</AppText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          <Icon name={percent < 0 ? 'arrowDown' : 'arrowUp'} color={changeColor} size={14} strokeWidth={2.2} />
          <AppText variant="label" color={changeColor}>
            {change}
          </AppText>
        </View>
      </View>
      <Svg width={width} height={HEIGHT} style={{ alignSelf: 'flex-end' }}>
        <Defs>
          <LinearGradient id="price" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={theme.primarySoft} />
            <Stop offset="1" stopColor={theme.lavender} />
          </LinearGradient>
        </Defs>
        <Path d={`${line}L${end.x} ${HEIGHT}L${points[0].x} ${HEIGHT}Z`} fill="url(#price)" />
        <Path
          d={line}
          stroke={theme.primary}
          strokeWidth={2.4}
          strokeLinejoin="round"
          strokeLinecap="round"
          fill="none"
        />
        <Circle cx={end.x} cy={end.y} r={5.5} fill={theme.primary} />
      </Svg>
    </View>
  );
}

// Keeps the space while the prices load.
export function PriceChartSkeleton() {
  return (
    <View style={{ minHeight: HEIGHT + scale(21) }}>
      <AppText variant="label">13-Week Price</AppText>
    </View>
  );
}
