import type { ReactNode } from 'react';
import { View } from 'react-native';

import type { ServerCard } from '@/api/types';
import { AppText } from '@/components/AppText';
import { LateValue } from '@/components/LateValue';
import { ValueBar } from '@/components/ValueBar';
import { typography, type ColorName } from '@/theme';
import { formatCount, formatGradeNumber, formatPrice } from '@/utils/format';

import { changeWords, readPrices } from './price/prices';

const CHANGE_UP_TO = 1.15; // With a larger font size there is no room for "down 20¢". The poster says it too.
const LABELS = ['Price', 'Grade', 'Copies'];
// For a screen DESIGN_WIDTH wide. The price gets what is left. The copies, up to "13,279", grow with the font size.
const GRADE_WIDTH = 82;
const COPIES_WIDTH = 72;
const BARS = [84, 26, 40]; // the same way: what stands there until the values are known

type Facts = Pick<ServerCard, 'grade' | 'priceCents' | 'population' | 'priceHistory'>;

const textScale = (fontScale: number) => Math.min(fontScale, typography.heading.maxScale);
const valueHeight = (fontScale: number) => typography.heading.lineHeight * textScale(fontScale);

// The room for the facts. It is the same for every card, so the card has its place before they are loaded.
export const factsHeight = (fontScale: number) =>
  typography.label.lineHeight * Math.min(fontScale, typography.label.maxScale) +
  valueHeight(fontScale);

type Props = {
  facts?: Facts; // undefined: still loading, or failed
  failed: boolean;
  offline: boolean;
  muted: boolean;
  unit: number;
  fontScale: number;
};

// The labels are there from the start, and each value has a fixed place below its own. So nothing moves when the
// values arrive.
export function CardFacts({ facts, failed, offline, muted, unit, fontScale }: Props) {
  const size = { unit, fontScale };
  return (
    <View>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <FactRow {...size}>
          {LABELS.map((label) => (
            <AppText key={label} variant="label" weight="medium" color="textFaded">
              {label}
            </AppText>
          ))}
        </FactRow>
      </View>
      {failed && !facts ? (
        <MissingFacts offline={offline} />
      ) : (
        <LateValue waiting={<WaitingFacts {...size} />}>
          {facts ? <FactValues facts={facts} muted={muted} {...size} /> : null}
        </LateValue>
      )}
    </View>
  );
}

type Size = Pick<Props, 'unit' | 'fontScale'>;

function FactValues({ facts, muted, ...size }: { facts: Facts; muted: boolean } & Size) {
  const color = muted ? 'textSecondary' : 'textPrimary';
  const hasChange = facts.priceHistory.length > 1 && size.fontScale <= CHANGE_UP_TO;

  return (
    <FactRow {...size}>
      <Value label={LABELS[0]} value={formatPrice(facts.priceCents)} color={color}>
        {hasChange ? (
          <AppText variant="label" color="textSecondary">
            {`  ${changeWords(readPrices(facts.priceHistory)).change}`}
          </AppText>
        ) : null}
      </Value>
      <Value label={LABELS[1]} value={formatGradeNumber(facts.grade)} color={color} />
      <Value label={LABELS[2]} value={formatCount(facts.population)} color={color} />
    </FactRow>
  );
}

function WaitingFacts(size: Size) {
  const height = valueHeight(size.fontScale);
  return (
    <FactRow {...size}>
      {BARS.map((width) => (
        <View key={width} style={{ height, justifyContent: 'center' }}>
          <ValueBar width={width * size.unit} height={height * 0.6} />
        </View>
      ))}
    </FactRow>
  );
}

// In the place of the values: the tile already gave the rest of the first screen.
function MissingFacts({ offline }: { offline: boolean }) {
  return (
    <AppText
      testID="card-facts-missing"
      accessibilityLiveRegion="polite"
      variant="label"
      weight="medium"
      color="textSecondary"
    >
      {offline
        ? "You're offline. These load when you're back."
        : "These didn't load. Open the card again to retry."}
    </AppText>
  );
}

function FactRow({ children, unit, fontScale }: { children: ReactNode[] } & Size) {
  const [price, grade, copies] = children;
  return (
    <View style={{ flexDirection: 'row' }}>
      <View style={{ flex: 1 }}>{price}</View>
      <View style={{ width: GRADE_WIDTH * unit }}>{grade}</View>
      <View style={{ width: COPIES_WIDTH * unit * textScale(fontScale) }}>{copies}</View>
    </View>
  );
}

type ValueProps = { label: string; value: string; color: ColorName; children?: ReactNode };

function Value({ label, value, color, children }: ValueProps) {
  return (
    <View accessible accessibilityLabel={`${label}, ${value}`}>
      <AppText variant="heading" color={color} numberOfLines={1}>
        {value}
        {children}
      </AppText>
    </View>
  );
}
