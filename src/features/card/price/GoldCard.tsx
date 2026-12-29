import {
  Box,
  BoxShadow,
  Group,
  Paint,
  Path,
  rect,
  RoundedRect,
  rrect,
  TextBlob,
  type SkTypeface,
} from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { useDerivedValue } from 'react-native-reanimated';

import { SPARKLE, SPARKLE_SIZE } from '@/components/Shapes';
import { useTheme } from '@/theme';
import { GIANT_SPACING } from '@/utils/giantText';

import { makeFont, makeLine } from './chartFont';
import { heightAt, type ChartLayout } from './chartLayout';
import { weekWords, type Prices } from './prices';
import type { Scrub } from './useScrub';

// All sizes are for a screen DESIGN_WIDTH wide. The text is placed by the line it stands on.
const EDGE = 6;
const CORNER = 13;
const TITLE = { size: 15.5, x: 13, y: 22 };
const PRICE = { size: 36, x: 11, y: 56.5 };
const COMPARED = { size: 14, x: 13, y: 77 };
const NOW = { size: 18, y: 22 };
const SMALL_SPACING = -0.024;
const STAR = { width: 38, right: 25, y: 22 }; // cut off by the edge of the card
const MARK = { width: 19, height: 26.6, corner: 4, edge: 3.5 };
const GHOST = 0.38; // the "now" that waits for the card to come back

type Props = Scrub & { chart: ChartLayout; prices: Prices; typeface: SkTypeface };

// The part of the chart that follows the finger: the golden week on the line, and the card above it. At rest that
// card is small and says "now". It stops at the edge of the screen, and the pole goes on to the week.
export function GoldCard({ chart, prices, typeface, place, open, waiting }: Props) {
  const theme = useTheme();
  const { unit, text, width, firstX, step, ys, now, card, edgeRoom, last } = chart;

  // Made once for all weeks, so the finger only picks one.
  const { titles, amounts, comparisons, nowLine, cardWidth } = useMemo(() => {
    const words = prices.cents.map((_, week) => weekWords(prices, week));
    const fontOf = (size: number) => makeFont(typeface, size * text);
    const make = (list: string[], size: number, spacing: number) => {
      const font = fontOf(size);
      return list.map((line) => makeLine(font, line, spacing));
    };
    const lines = {
      titles: make(
        words.map(({ title }) => title),
        TITLE.size,
        SMALL_SPACING,
      ),
      amounts: make(
        words.map(({ price }) => price),
        PRICE.size,
        GIANT_SPACING,
      ),
      comparisons: make(
        words.map(({ compared }) => compared),
        COMPARED.size,
        SMALL_SPACING,
      ),
    };
    const widest = Math.max(
      ...Object.values(lines).flatMap((list) => list.map((line) => line.width)),
    );
    return {
      titles: lines.titles.map((line) => line.blob),
      amounts: lines.amounts.map((line) => line.blob),
      comparisons: lines.comparisons.map((line) => line.blob),
      nowLine: makeLine(fontOf(NOW.size), 'now', SMALL_SPACING),
      cardWidth: Math.min(width - edgeRoom * 2, Math.max(card.width, widest + 26 * text)),
    };
  }, [prices, typeface, text, width, edgeRoom, card.width]);

  const week = useDerivedValue(() => Math.round(place.value));
  const title = useDerivedValue(() => titles[week.value]);
  const amount = useDerivedValue(() => amounts[week.value]);
  const compared = useDerivedValue(() => comparisons[week.value]);

  const markMoved = useDerivedValue(() => [
    { translateX: firstX + place.value * step },
    { translateY: heightAt(place.value, ys) },
  ]);

  // The card grows out of "now". Its middle is above the week, but never past the edge of the screen.
  const leftFor = (x: number, size: number) => {
    'worklet';
    return Math.max(edgeRoom, Math.min(width - edgeRoom - size, x - size / 2));
  };
  const size = useDerivedValue(() => ({
    width: now.width + (cardWidth - now.width) * open.value,
    height: now.height + (card.height - now.height) * open.value,
  }));
  const cardMoved = useDerivedValue(() => [
    { translateX: leftFor(firstX + place.value * step, size.value.width) },
    { translateY: now.top + (card.top - now.top) * open.value },
  ]);
  const corner = CORNER * text;
  const face = useDerivedValue(() =>
    rrect(rect(0, 0, size.value.width, size.value.height), corner, corner),
  );
  const side = useDerivedValue(() =>
    rrect(rect(0, EDGE * text, size.value.width, size.value.height), corner, corner),
  );
  const closed = useDerivedValue(() => 1 - open.value);
  const ghost = useDerivedValue(() => GHOST * waiting.value * open.value);

  const nowX = (now.width - nowLine.width) / 2;
  const nowPlace = [
    { translateX: leftFor(firstX + last * step, now.width) },
    { translateY: now.top },
  ];
  const mark = {
    x: (-MARK.width / 2) * unit,
    width: MARK.width * unit,
    height: MARK.height * unit,
    r: MARK.corner * unit,
  };
  const markTop = (-MARK.height / 2) * unit;

  return (
    <>
      <Group transform={nowPlace} layer={<Paint opacity={ghost} />}>
        <RoundedRect
          x={0}
          y={EDGE * text}
          width={now.width}
          height={now.height}
          r={corner}
          color={theme.accentEdge}
        />
        <RoundedRect
          x={0}
          y={0}
          width={now.width}
          height={now.height}
          r={corner}
          color={theme.accent}
        />
        <TextBlob blob={nowLine.blob} x={nowX} y={NOW.y * text} color={theme.onAccent} />
      </Group>
      <Group transform={markMoved}>
        <RoundedRect {...mark} y={markTop + MARK.edge * unit} color={theme.accentEdge} />
        <RoundedRect {...mark} y={markTop} color={theme.accent} />
      </Group>
      <Group transform={cardMoved}>
        <Box box={side} color={theme.accentEdge}>
          <BoxShadow dx={0} dy={8 * unit} blur={14 * unit} color={theme.softShadow} />
        </Box>
        <Box box={face} color={theme.accent} />
        <TextBlob
          blob={nowLine.blob}
          x={nowX}
          y={NOW.y * text}
          color={theme.onAccent}
          opacity={closed}
        />
        <Group clip={face} opacity={open}>
          <Path
            path={SPARKLE}
            color={theme.accentTint}
            transform={[
              { translateX: cardWidth - STAR.right * text },
              { translateY: STAR.y * text },
              { scale: (STAR.width / SPARKLE_SIZE.width) * text },
              { rotate: Math.PI / 15 },
            ]}
          />
          <TextBlob blob={title} x={TITLE.x * text} y={TITLE.y * text} color={theme.onAccent} />
          <TextBlob blob={amount} x={PRICE.x * text} y={PRICE.y * text} color={theme.primary} />
          <TextBlob
            blob={compared}
            x={COMPARED.x * text}
            y={COMPARED.y * text}
            color={theme.onAccent}
          />
        </Group>
      </Group>
    </>
  );
}
