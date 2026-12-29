import { View } from 'react-native';

import type { ServerCardPage } from '@/api/types';
import { AppText } from '@/components/AppText';
import { formatCount, formatGradeNumber } from '@/utils/format';
import { fitLine, GIANT_SPACING, giantWidth } from '@/utils/giantText';

import { Section } from '../Section';
import { copyCards } from './copies';
import { CopyGrid } from './CopyGrid';
import { Rarer } from './Rarer';

// All numbers are for a screen DESIGN_WIDTH wide.
const ROOM = 352;
const NUMBER = { size: 134, room: 200, line: 112 };
const WORD_SIZE = 48;
const GAP = 18;

type Props = { card: ServerCardPage; owned?: boolean; unit: number };

// How many copies there are at the grade of this card, as a giant number and as small cards.
export function CopiesSection({ card, owned, unit }: Props) {
  const count = formatCount(card.population);
  const word = card.population === 1 ? 'copy' : 'copies';
  const grade = `at grade ${formatGradeNumber(card.grade)}`;
  const { each } = copyCards(card.population);

  const size = fitLine(count, NUMBER.size, NUMBER.room);
  const wordSize = fitLine(word, WORD_SIZE, ROOM - giantWidth(count) * size - GAP);

  return (
    <Section
      color="page"
      edge={33 * unit}
      up={80 * unit}
      testID="copies"
      style={{ paddingTop: 78 * unit, paddingHorizontal: 30 * unit, paddingBottom: 72 * unit }}
    >
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel={`${count} ${word} ${grade}`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: GAP * unit }}
      >
        <AppText
          color="primary"
          weight="extraBold"
          allowFontScaling={false}
          style={{
            fontSize: size * unit,
            lineHeight: NUMBER.line * unit,
            letterSpacing: GIANT_SPACING * size * unit,
          }}
        >
          {count}
        </AppText>
        <View style={{ flexShrink: 1 }}>
          <AppText
            weight="extraBold"
            allowFontScaling={false}
            style={{
              fontSize: wordSize * unit,
              lineHeight: wordSize * 1.05 * unit,
              letterSpacing: GIANT_SPACING * wordSize * unit,
            }}
          >
            {word}
          </AppText>
          <AppText variant="heading" weight="extraBold">
            {grade}
          </AppText>
        </View>
      </View>
      <CopyGrid card={card} owned={owned} unit={unit} />
      {each > 1 ? (
        <AppText variant="large" weight="extraBold" style={{ marginTop: 16 * unit }}>
          {`1 card here is ${formatCount(each)} copies`}
        </AppText>
      ) : null}
      {card.compared ? <Rarer compared={card.compared} unit={unit} /> : null}
    </Section>
  );
}
