import {
  DashPathEffect,
  Group,
  Path,
  RoundedRect,
  TextBlob,
  type SkTypeface,
} from '@shopify/react-native-skia';
import { useMemo } from 'react';

import { useTheme, type ColorName } from '@/theme';
import { formatPrice } from '@/utils/format';

import { makeFont, makeLine, type ChartLine } from './chartFont';
import { monthLabels, type ChartLayout } from './chartLayout';
import { shortWeek, type Prices } from './prices';

// All sizes are for a screen DESIGN_WIDTH wide.
const MARK = { width: 14, height: 20, corner: 3, edge: 2.5 }; // the tiny card of a week
const LABEL_SIZE = 14.5;
const LABEL_SPACING = -0.014;
const HALO = 9; // around a label, in the colour of the poster, so the line and the pole do not touch it
const HIGH_END = 330; // The label of the highest price ends here, so it stays clear of "now".

type Props = { chart: ChartLayout; prices: Prices; typeface: SkTypeface };

// The part of the chart that never changes: the line, a tiny card for each week, the highest and the lowest price,
// and the months.
export function StillChart({ chart, prices, typeface }: Props) {
  const theme = useTheme();
  const { unit, text, firstX, step, ys, monthsY, textLeft, textRight } = chart;
  const { cents, high, low, last, isFlat } = prices;
  const xOf = (week: number) => firstX + week * step;

  const lines = useMemo(() => {
    const font = makeFont(typeface, LABEL_SIZE * text);
    const make = (words: string) => makeLine(font, words, LABEL_SPACING);
    return {
      flat: make(`${formatPrice(cents[0])} in all ${cents.length} weeks`),
      high: make(`high ${formatPrice(cents[high])}, ${shortWeek(prices, high)}`),
      low: make(`low ${formatPrice(cents[low])}, ${shortWeek(prices, low)}`),
      months: monthLabels(prices.days).map(({ week, text: words }) => ({
        week,
        line: make(words),
      })),
    };
  }, [typeface, text, prices, cents, high, low]);

  // A label starts a little before its week, and stays between the two margins.
  const labelX = (week: number, line: ChartLine, end: number) =>
    Math.max(textLeft, Math.min(xOf(week) - 10 * unit, end - line.width));

  const monthX = (week: number, { width }: ChartLine) => {
    if (week === 0) return textLeft;
    return week === last ? textRight - width : xOf(week) - width / 2;
  };

  const path = ys.map((y, week) => `${week === 0 ? 'M' : 'L'}${xOf(week)} ${y}`).join(' ');
  const mark = {
    width: MARK.width * unit,
    height: MARK.height * unit,
    r: MARK.corner * unit,
  };

  return (
    <Group>
      <Path
        path={path}
        style="stroke"
        strokeWidth={5 * unit}
        strokeJoin="round"
        strokeCap="round"
        color={theme.violet}
      />
      {isFlat ? (
        <Label
          line={lines.flat}
          x={(chart.width - lines.flat.width) / 2}
          y={ys[0] - 24 * unit}
          color="textOnPrimary"
          halo={HALO * unit}
        />
      ) : (
        <>
          {[high, low].map((week) => (
            <Path
              key={week}
              path={`M${textLeft} ${ys[week]}H${textRight}`}
              style="stroke"
              strokeWidth={2 * unit}
              strokeCap="round"
              color={theme.violet}
            >
              <DashPathEffect intervals={[unit, 7 * unit]} />
            </Path>
          ))}
          <Label
            line={lines.high}
            x={labelX(high, lines.high, HIGH_END * unit)}
            y={ys[high] - 19 * unit}
            color="textOnPrimary"
            halo={HALO * unit}
          />
          <Label
            line={lines.low}
            x={labelX(low, lines.low, textRight)}
            y={ys[low] + 28 * text}
            color="textOnPrimary"
            halo={HALO * unit}
          />
        </>
      )}
      {ys.map((y, week) => {
        const x = xOf(week) - mark.width / 2;
        const top = y - mark.height / 2;
        return (
          <Group key={week}>
            <RoundedRect {...mark} x={x} y={top + MARK.edge * unit} color={theme.creamEdge} />
            <RoundedRect {...mark} x={x} y={top} color={theme.cream} />
          </Group>
        );
      })}
      {lines.months.map(({ week, line }) => (
        <Label key={week} line={line} x={monthX(week, line)} y={monthsY} color="primarySoft" />
      ))}
    </Group>
  );
}

type LabelProps = { line: ChartLine; x: number; y: number; color: ColorName; halo?: number };

function Label({ line, x, y, color, halo }: LabelProps) {
  const theme = useTheme();
  return (
    <Group>
      {halo ? (
        <TextBlob
          blob={line.blob}
          x={x}
          y={y}
          style="stroke"
          strokeWidth={halo}
          strokeJoin="round"
          color={theme.primary}
        />
      ) : null}
      <TextBlob blob={line.blob} x={x} y={y} color={theme[color]} />
    </Group>
  );
}
