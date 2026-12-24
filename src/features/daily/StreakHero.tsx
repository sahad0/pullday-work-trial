import { useState } from 'react';
import { useWindowDimensions, View, type ViewStyle } from 'react-native';

import { AppText } from '@/components/AppText';
import { Flame } from '@/components/Flame';
import { PopIn } from '@/components/PopIn';
import { Arch } from '@/components/Shapes';
import { spacing } from '@/theme';
import { weekdayLetter } from '@/utils/day';
import { scale } from '@/utils/scale';

import { Arrive } from './Arrive';
import { BoneBar } from './Bone';
import { Dot, DOT_SIZE } from './Dot';
import { useLanding } from './landing';
import type { WeekDay } from './week';

// Seven hidden days, so the space is already right while the data loads.
const BLANK_WEEK: { day?: string; status: WeekDay['status'] }[] = Array(7).fill({ status: 'empty' });

const WEEK_ROW: ViewStyle = {
  flexDirection: 'row',
  justifyContent: 'space-between',
  paddingLeft: scale(48),
  paddingRight: scale(40),
};

function spokenSummary(streak: number, week?: WeekDay[]): string {
  if (!week) return `${streak} day streak`;
  const done = week.filter((day) => day.status === 'done').length;
  const doneToday = week.at(-1)?.status === 'done';
  return `${streak} day streak. You finished ${done} of the last 7 days. Today is ${doneToday ? 'done' : 'not done yet'}.`;
}

type Props = { streak?: number; week?: WeekDay[] };

export function StreakHero({ streak, week }: Props) {
  const { width } = useWindowDimensions();
  const landed = useLanding()?.landed;
  // This number flew in with the sign-in picture. Any later number pops in.
  const [landedStreak] = useState(landed ? streak : undefined);
  const number = (
    <AppText variant="numeral" color="primary">
      {streak ?? ' '}
    </AppText>
  );

  return (
    <View
      accessible
      accessibilityLabel={streak !== undefined ? spokenSummary(streak, week) : 'Loading your streak'}
      style={{ paddingTop: scale(12) }}
    >
      <View style={{ position: 'absolute', top: scale(26) }}>
        <Arch width={width} />
      </View>

      <View style={{ flexDirection: 'row', gap: scale(20), paddingLeft: scale(50) }}>
        <Flame size={scale(105)} />
        <View>
          {/* The key replays the pop when the number changes. */}
          {streak !== undefined && streak === landedStreak ? (
            number
          ) : (
            <PopIn key={streak} delay={80}>
              {number}
            </PopIn>
          )}
          <AppText variant="subhead" weight="bold" style={{ marginTop: -scale(13) }}>
            day streak
          </AppText>
        </View>
      </View>

      <View style={{ marginTop: spacing.xs }}>
        {landed ? <WeekBones /> : null}
        {/* The key: an empty row first, and the days arrive later. */}
        <Arrive key={week ? 'week' : 'blank'} order={1}>
          <View style={WEEK_ROW}>
            {(week ?? BLANK_WEEK).map(({ day, status }, index) => (
              <View key={index} style={{ alignItems: 'center', opacity: day ? 1 : 0 }}>
                <AppText variant="label" weight="extraBold">
                  {day ? weekdayLetter(day) : ' '}
                </AppText>
                <Dot key={status} status={status} order={index} />
              </View>
            ))}
          </View>
        </Arrive>
      </View>
    </View>
  );
}

// Seven grey circles, exactly below the circles of the days.
function WeekBones() {
  return (
    <View style={[WEEK_ROW, { position: 'absolute', bottom: 0, left: 0, right: 0 }]}>
      {BLANK_WEEK.map((_, index) => (
        <View key={index} style={{ width: DOT_SIZE, height: DOT_SIZE }}>
          <BoneBar shape="pill" />
        </View>
      ))}
    </View>
  );
}
