import { useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Flame } from '@/components/Flame';
import { spacing, typography } from '@/theme';
import { formatCount } from '@/utils/format';
import { fitLine, GIANT_SPACING } from '@/utils/giantText';
import { scale } from '@/utils/scale';

import { Bone } from './Bone';
import { TEXT_MARGIN } from './layout';
import { StreakButton, type StreakProps } from './StreakButton';
import { StreakNumber } from './StreakNumber';
import { WeekRow } from './WeekRow';

const FLAME = scale(105);
const GAP = scale(20);
const LEFT = scale(50);
const LABEL_UP = scale(13); // The label moves into the empty space below the number.
const COMMA = scale(6); // The comma hangs below the number, so the label leaves it some space.
const FULL = typography.numeral;

// The large streak, while there is something to do today. When the day is done it is a StreakLine.
export function StreakHero({ streak, best, week }: StreakProps) {
  const { width, fontScale } = useWindowDimensions();
  const text = streak === undefined ? '00' : formatCount(streak); // While it loads, a placeholder is as wide as two digits.
  // From 100 on the digits stand closer together, and the number gets smaller until it fits beside the flame.
  const isLong = text.length > 2;
  const largest = FULL.fontSize * Math.min(fontScale, FULL.maxScale);
  const size = isLong
    ? fitLine(text, largest, width - LEFT - FLAME - GAP - TEXT_MARGIN)
    : FULL.fontSize;
  const shrink = size / FULL.fontSize;
  const lineHeight = FULL.lineHeight * shrink;
  const labelUp = LABEL_UP * shrink - (text.length > 3 ? COMMA : 0);

  const number = (
    <AppText
      variant="numeral"
      color="primary"
      allowFontScaling={!isLong} // The size of a long number already has the font size of the phone in it.
      style={isLong && { fontSize: size, lineHeight, letterSpacing: GIANT_SPACING * size }}
    >
      {text}
    </AppText>
  );

  return (
    <View style={{ paddingTop: scale(12) }}>
      <StreakButton
        streak={streak}
        best={best}
        week={week}
        style={{ alignSelf: 'flex-start', flexDirection: 'row', gap: GAP, paddingLeft: LEFT }}
      >
        <Flame size={FLAME} />
        {/* The label stays where it is. A smaller number comes down to it. */}
        <View style={{ marginTop: FULL.lineHeight - LABEL_UP - (lineHeight - labelUp) }}>
          {streak === undefined ? (
            <Bone>{number}</Bone>
          ) : (
            <StreakNumber streak={streak}>{number}</StreakNumber>
          )}
          <AppText variant="subhead" weight="bold" style={{ marginTop: -labelUp }}>
            day streak
          </AppText>
        </View>
      </StreakButton>

      <WeekRow
        week={week}
        style={{ marginTop: spacing.md, paddingLeft: scale(45), paddingRight: scale(37) }}
      />
    </View>
  );
}
