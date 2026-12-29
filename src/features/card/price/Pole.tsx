import { Group, Line, vec } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';

import { useTheme } from '@/theme';

import { heightAt, type ChartLayout } from './chartLayout';
import type { Scrub } from './useScrub';

type Props = Pick<Scrub, 'place' | 'open'> & { chart: ChartLayout };

const BELOW_OPACITY = 0.4;

// From the gold card down to its week. While the finger is there, a paler part goes on to the months. It is behind
// the line of the prices.
export function Pole({ chart, place, open }: Props) {
  const theme = useTheme();
  const { unit, firstX, step, ys, now, card, poleEnd } = chart;

  const moved = useDerivedValue(() => [{ translateX: firstX + place.value * step }]);
  const top = useDerivedValue(() => {
    const from = now.top + now.height;
    return vec(0, from + (card.top + card.height - from) * open.value);
  });
  const week = useDerivedValue(() => vec(0, heightAt(place.value, ys)));
  const belowOpacity = useDerivedValue(() => BELOW_OPACITY * open.value);

  return (
    <Group transform={moved}>
      <Line p1={top} p2={week} strokeWidth={3.5 * unit} color={theme.accent} />
      <Line
        p1={week}
        p2={vec(0, poleEnd)}
        strokeWidth={3 * unit}
        color={theme.accent}
        opacity={belowOpacity}
      />
    </Group>
  );
}
