import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Flame } from '@/components/Flame';
import { Word } from '@/features/onboarding/Word';

import { TEXT_MARGIN } from './layout';
import { StreakButton, type StreakProps } from './StreakButton';
import { FLAME, HEIGHT, streakLineLayout, WEEK } from './streakLineLayout';
import { StreakNumber } from './StreakNumber';
import { WeekRow } from './WeekRow';

// The small streak, when all cards are sorted: the flame, the number and the week stand on one line.
// A long number, or a narrow window, has no room for that, so it stands above the week.
export function StreakLine({ streak, best, week }: StreakProps & { streak: number }) {
  const { width } = useWindowDimensions();
  const { text, size, isAbove, left, ground, week: below } = streakLineLayout(width, streak);

  return (
    <View style={{ minHeight: HEIGHT, justifyContent: 'flex-end' }}>
      {/* It is as high as the whole line, and leaves out the week: that lies beside it, or on top of it. */}
      <StreakButton
        streak={streak}
        best={best}
        week={week}
        style={{ ...StyleSheet.absoluteFill, right: isAbove ? 0 : TEXT_MARGIN + WEEK }}
      >
        <View style={{ position: 'absolute', left: TEXT_MARGIN, bottom: 0 }}>
          <Flame size={FLAME} />
        </View>
        <StreakNumber streak={streak} style={{ position: 'absolute', left, top: ground }}>
          <Word size={size} color="primary" style={{}}>
            {text}
          </Word>
        </StreakNumber>
      </StreakButton>
      <View
        style={
          isAbove
            ? { marginLeft: below.left, marginTop: below.top }
            : { position: 'absolute', right: TEXT_MARGIN, bottom: 0 }
        }
      >
        <WeekRow week={week} size="small" style={{ width: WEEK }} />
      </View>
    </View>
  );
}
