import { View } from 'react-native';

import type { ServerCard } from '@/api/types';
import { AppText } from '@/components/AppText';
import { typography, type ColorName } from '@/theme';
import { formatGrade, formatPrice, formatSetName } from '@/utils/format';

const SHORT_SET = 12; // A set name up to this many letters is as large as the grade and the price.
const ONE_ROW_UP_TO = 1.15; // With a larger font size the set gets a row of its own.
const ROW_GAP = 6;
const DOTS_ROOM = 4; // Android draws the last dot of "…" a little outside the line.
const SET_DROP = 4; // The small letters of a long set stand level with the larger ones beside them.

export type Facts = Pick<ServerCard, 'setName' | 'grader' | 'grade' | 'priceCents'>;

const isStacked = (fontScale: number) => fontScale > ONE_ROW_UP_TO;

// The room for the facts. It is the same for every card, with two lines for the set, so the card has its
// place before the facts are loaded.
export function factsHeight(fontScale: number) {
  const { label, heading } = typography;
  const small = label.lineHeight * Math.min(fontScale, label.maxScale);
  const large = heading.lineHeight * Math.min(fontScale, heading.maxScale);
  const set = small * 3 + SET_DROP; // its label and two lines
  return isStacked(fontScale) ? set + ROW_GAP + small + large : set;
}

type Props = { facts: Facts; muted: boolean; unit: number; fontScale: number };

export function CardFacts({ facts, muted, unit, fontScale }: Props) {
  const set = formatSetName(facts.setName);
  const long = set.length > SHORT_SET;
  const columns = { flexDirection: 'row', gap: (long ? 24 : 34) * unit } as const;
  const color = muted ? 'textSecondary' : 'textPrimary';

  const setFact = <Fact label="Set" value={set} color={color} long={long} />;
  const numbers = (
    <>
      <Fact label="Grade" value={formatGrade(facts.grader, facts.grade)} color={color} />
      <Fact label="Price" value={formatPrice(facts.priceCents)} color={color} />
    </>
  );

  if (isStacked(fontScale)) {
    return (
      <View style={{ gap: ROW_GAP }}>
        {setFact}
        <View style={columns}>{numbers}</View>
      </View>
    );
  }
  return (
    <View style={columns}>
      {setFact}
      {numbers}
    </View>
  );
}

// In the room of the facts while there are none: the tile already gave the rest of the page.
export function MissingFacts({ offline, unit }: { offline: boolean; unit: number }) {
  return (
    <View>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ flexDirection: 'row', gap: 34 * unit }}
      >
        {['Set', 'Grade', 'Price'].map((label) => (
          <AppText key={label} variant="label" weight="medium" color="textFaded">
            {label}
          </AppText>
        ))}
      </View>
      <AppText
        testID="card-facts-missing"
        variant="label"
        weight="medium"
        color="textSecondary"
        accessibilityLiveRegion="polite"
      >
        {offline
          ? "You're offline. These load when you're back."
          : "These didn't load. Open the card again to retry."}
      </AppText>
    </View>
  );
}

type FactProps = { label: string; value: string; color: ColorName; long?: boolean };

// Only the set can be long. It gives way to the other two: smaller, on two lines, and then cut with "…".
// A screen reader still says all of it.
function Fact({ label, value, color, long = false }: FactProps) {
  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${value}`}
      style={{ flexShrink: label === 'Set' ? 1 : 0 }}
    >
      <AppText variant="label" weight="medium" color="textFaded">
        {label}
      </AppText>
      <AppText
        variant={long ? 'label' : 'heading'}
        color={color}
        numberOfLines={long ? 2 : 1}
        style={
          long
            ? { fontSize: typography.body.fontSize, marginTop: SET_DROP, paddingRight: DOTS_ROOM }
            : undefined
        }
      >
        {value}
      </AppText>
    </View>
  );
}
