import { View, type ViewStyle } from 'react-native';

import { AppText } from '@/components/AppText';
import { typography } from '@/theme';
import { weekdayLetter } from '@/utils/day';
import { scale } from '@/utils/scale';

import { Arrive } from './Arrive';
import { BoneBar } from './Bone';
import { Dot, DOT_SIZE } from './Dot';
import { useLanding } from './landing';
import type { WeekDay } from './week';

// Seven hidden days, so the space is already right while the data loads.
const BLANK_WEEK: { day?: string; status: WeekDay['status'] }[] = Array(7).fill({ status: 'empty' });

const SIZES = {
  large: { dot: DOT_SIZE, letter: undefined, maxScale: typography.label.maxScale },
  small: { dot: scale(18), letter: { fontSize: scale(13), lineHeight: scale(18), marginBottom: scale(3) }, maxScale: 1.35 },
};

type Props = { week?: WeekDay[]; size?: keyof typeof SIZES; style: ViewStyle };

// The last 7 days: a letter and a circle for each.
export function WeekRow({ week, size = 'large', style }: Props) {
  const landed = useLanding()?.landed;
  const { dot, letter, maxScale } = SIZES[size];
  const row: ViewStyle = { flexDirection: 'row', justifyContent: 'space-between' };

  return (
    <View style={style}>
      {landed ? (
        // Seven grey circles, exactly below the circles of the days.
        <View style={[row, style, { position: 'absolute', bottom: 0, left: 0, right: 0 }]}>
          {BLANK_WEEK.map((_, index) => (
            <View key={index} style={{ width: dot, height: dot }}>
              <BoneBar shape="pill" />
            </View>
          ))}
        </View>
      ) : null}
      {/* The key: an empty row first, and the days arrive later. */}
      <Arrive key={week ? 'week' : 'blank'} order={1}>
        <View style={row}>
          {(week ?? BLANK_WEEK).map(({ day, status }, index) => (
            <View key={index} style={{ width: dot, opacity: day ? 1 : 0 }}>
              {/* Wider than its circle, so a large "W" is not cut off. */}
              <AppText
                variant="label"
                weight="extraBold"
                align="center"
                maxFontSizeMultiplier={maxScale}
                style={[{ marginHorizontal: -dot / 2 }, letter]}
              >
                {day ? weekdayLetter(day) : ' '}
              </AppText>
              <Dot key={status} status={status} order={index} size={dot} />
            </View>
          ))}
        </View>
      </Arrive>
    </View>
  );
}
