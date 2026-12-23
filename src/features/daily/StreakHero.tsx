import { useWindowDimensions, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Flame } from '@/components/Flame';
import { PopIn } from '@/components/PopIn';
import { Arch } from '@/components/Shapes';
import { spacing } from '@/theme';
import { weekdayLetter } from '@/utils/day';
import { scale } from '@/utils/scale';

import { Dot } from './Dot';
import type { WeekDay } from './week';

// Seven hidden days, so the space is already right while the data loads.
const BLANK_WEEK: { day?: string; status: WeekDay['status'] }[] = Array(7).fill({ status: 'empty' });

function spokenSummary(streak: number, week: WeekDay[]): string {
  const done = week.filter((day) => day.status === 'done').length;
  const doneToday = week.at(-1)?.status === 'done';
  return `${streak} day streak. You finished ${done} of the last 7 days. Today is ${doneToday ? 'done' : 'not done yet'}.`;
}

type Props = { streak?: number; week?: WeekDay[] };

export function StreakHero({ streak, week }: Props) {
  const { width } = useWindowDimensions();

  return (
    <View
      accessible
      accessibilityLabel={week && streak !== undefined ? spokenSummary(streak, week) : 'Loading your streak'}
      style={{ paddingTop: scale(12) }}
    >
      <View style={{ position: 'absolute', top: scale(26) }}>
        <Arch width={width} />
      </View>

      <View style={{ flexDirection: 'row', gap: scale(20), paddingLeft: scale(50) }}>
        <Flame size={scale(105)} />
        <View>
          {/* The key replays the pop when the number changes. */}
          <PopIn key={streak} delay={80}>
            <AppText variant="numeral" color="primary">
              {streak ?? ' '}
            </AppText>
          </PopIn>
          <AppText variant="subhead" weight="bold" style={{ marginTop: -scale(13) }}>
            day streak
          </AppText>
        </View>
      </View>

      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginTop: spacing.xs,
          paddingLeft: scale(48),
          paddingRight: scale(40),
        }}
      >
        {(week ?? BLANK_WEEK).map(({ day, status }, index) => (
          <View key={index} style={{ alignItems: 'center', opacity: day ? 1 : 0 }}>
            <AppText variant="label" weight="extraBold">
              {day ? weekdayLetter(day) : ' '}
            </AppText>
            <Dot key={status} status={status} order={index} />
          </View>
        ))}
      </View>
    </View>
  );
}
