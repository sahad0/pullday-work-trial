import { useWindowDimensions, View } from 'react-native';

import { Flame } from '@/components/Flame';
import { Word } from '@/features/onboarding/Word';
import { formatCount } from '@/utils/format';
import { DIGIT_HEIGHT, fitLine } from '@/utils/giantText';
import { scale } from '@/utils/scale';

import { TEXT_MARGIN } from './layout';
import { StreakNumber } from './StreakNumber';
import { spokenStreak, type WeekDay } from './week';
import { WeekRow } from './WeekRow';

const HEIGHT = scale(78);
const FLAME = scale(56);
const NUMBER = { left: TEXT_MARGIN + FLAME + scale(8), size: scale(80) };
const WEEK = scale(174); // the width of the seven days
const ABOVE = { size: scale(46), top: scale(6), gap: scale(7) }; // a long number, above the seven days

// The streak of a finished day: the flame, the number and the week stand on one line.
// A long number has no room for that, so it stands above the week.
export function StreakLine({ streak, week }: { streak: number; week?: WeekDay[] }) {
  const { width } = useWindowDimensions();
  const text = formatCount(streak);
  const room = width - NUMBER.left - TEXT_MARGIN;
  const fitBeside = (number: string) => fitLine(number, NUMBER.size, room - WEEK - scale(12));
  // Only the count of digits decides. Otherwise 1,111 and 1,112 could stand in different places.
  const isAbove = text.length > 2 && fitBeside(text.replace(/\d/g, '0')) < ABOVE.size;
  const size = isAbove ? fitLine(text, ABOVE.size, room) : fitBeside(text);

  const number = (
    <Word size={size} color="primary" style={{}}>
      {text}
    </Word>
  );

  return (
    <View accessible accessibilityLabel={spokenStreak(streak, week)} style={{ minHeight: HEIGHT, justifyContent: 'flex-end' }}>
      <View style={{ position: 'absolute', left: TEXT_MARGIN, bottom: 0 }}>
        <Flame size={FLAME} />
      </View>
      {isAbove ? (
        <View style={{ marginLeft: NUMBER.left }}>
          <StreakNumber streak={streak} style={{ marginTop: ABOVE.top + DIGIT_HEIGHT * size, marginBottom: ABOVE.gap }}>
            {number}
          </StreakNumber>
          <WeekRow week={week} size="small" style={{ width: WEEK }} />
        </View>
      ) : (
        <>
          <StreakNumber streak={streak} style={{ position: 'absolute', left: NUMBER.left, top: HEIGHT }}>
            {number}
          </StreakNumber>
          <WeekRow week={week} size="small" style={{ position: 'absolute', right: TEXT_MARGIN, bottom: 0, width: WEEK }} />
        </>
      )}
    </View>
  );
}
