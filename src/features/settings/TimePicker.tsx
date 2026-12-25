import { useRef } from 'react';
import { View } from 'react-native';

import { fromClock, toClock, type Clock } from '@/features/reminder/time';

import { Wheel } from './Wheel';

const MINUTE_STEP = 5;
const HOURS = Array.from({ length: 12 }, (_, index) => String(index + 1));
const MINUTES = Array.from({ length: 60 / MINUTE_STEP }, (_, index) =>
  String(index * MINUTE_STEP).padStart(2, '0'),
);
const PERIODS: Clock['period'][] = ['AM', 'PM'];

type Props = { time: string; onChange: (time: string) => void };

// Three wheels for a time like "20:00". The time changes when a wheel stands still.
export function TimePicker({ time, onChange }: Props) {
  const { hour, minute, period } = toClock(time);

  // Two wheels can stop in the same moment, before the new `time` is here. So the last choice is kept here too.
  const latest = useRef<Clock>({ hour, minute, period });
  const change = (part: Partial<Clock>) => {
    latest.current = { ...latest.current, ...part };
    onChange(fromClock(latest.current));
  };

  return (
    <View style={{ flexDirection: 'row' }}>
      <Wheel
        testID="reminder-hour"
        label="Hour"
        spokenValue={`${hour} ${period}`}
        rows={HOURS}
        index={hour - 1}
        onChange={(index) => change({ hour: index + 1 })}
      />
      <Wheel
        testID="reminder-minute"
        label="Minutes"
        spokenValue={`${minute} minutes`}
        rows={MINUTES}
        index={Math.floor(minute / MINUTE_STEP)}
        onChange={(index) => change({ minute: index * MINUTE_STEP })}
      />
      <Wheel
        testID="reminder-period"
        label="AM or PM"
        spokenValue={period}
        rows={PERIODS}
        index={PERIODS.indexOf(period)}
        onChange={(index) => change({ period: PERIODS[index] })}
      />
    </View>
  );
}
