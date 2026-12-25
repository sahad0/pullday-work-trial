import { View, type ViewStyle } from 'react-native';

import { weekdayLetter } from '@/utils/day';
import { scale } from '@/utils/scale';

import { Arrive } from './Arrive';
import { BoneBar } from './Bone';
import { DayKey, keyCorner, keyHeight } from './DayKey';
import { useLanding } from './landing';
import { spokenWeek, type WeekDay } from './week';

// Seven hidden days, so the space is already right while the data loads.
const BLANK_WEEK: { day?: string; status: WeekDay['status'] }[] = Array(7).fill({
  status: 'empty',
});

const KEY_WIDTHS = { large: scale(34), small: scale(21) };

type Props = { week?: WeekDay[]; size?: keyof typeof KEY_WIDTHS; style: ViewStyle };

// The last 7 days: a key with a letter for each. Today is the last one.
export function WeekRow({ week, size = 'large', style }: Props) {
  const landed = useLanding()?.landed;
  const width = KEY_WIDTHS[size];
  const row: ViewStyle = { flexDirection: 'row', justifyContent: 'space-between' };

  return (
    <View
      accessible={week !== undefined}
      accessibilityLabel={week && spokenWeek(week)}
      importantForAccessibility={week ? 'yes' : 'no-hide-descendants'}
      style={style}
    >
      {landed || !week ? (
        // Seven grey keys, exactly below the keys of the days.
        <View style={[row, style, { position: 'absolute', bottom: 0, left: 0, right: 0 }]}>
          {BLANK_WEEK.map((_, index) => (
            <View key={index} style={{ width, height: keyHeight(width) }}>
              <BoneBar shape="pill" corner={keyCorner(width)} />
            </View>
          ))}
        </View>
      ) : null}
      {/* The key: an empty row first, and the days arrive later. */}
      <Arrive key={week ? 'week' : 'blank'} order={1}>
        <View style={row}>
          {(week ?? BLANK_WEEK).map(({ day, status }, index) => (
            <View key={index} style={{ opacity: day ? 1 : 0 }}>
              <DayKey
                key={status}
                letter={day ? weekdayLetter(day) : ' '}
                status={status}
                isToday={index === BLANK_WEEK.length - 1}
                order={index}
                width={width}
              />
            </View>
          ))}
        </View>
      </Arrive>
    </View>
  );
}
