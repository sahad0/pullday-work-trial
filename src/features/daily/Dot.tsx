import { View } from 'react-native';

import { Icon } from '@/components/Icon';
import { PopIn } from '@/components/PopIn';
import { radius, useTheme, type ColorName } from '@/theme';
import { scale } from '@/utils/scale';

import type { DayStatus } from './week';

export const DOT_SIZE = scale(28);

const COLORS: Record<DayStatus, { fill?: ColorName; border: ColorName }> = {
  done: { fill: 'primary', border: 'primary' },
  today: { fill: 'background', border: 'primary' },
  missed: { fill: 'danger', border: 'danger' },
  empty: { border: 'violet' },
};

// One circle in the week row or in the saved cards row. `order` makes them pop in one by one.
export function Dot({ status, order }: { status: DayStatus; order: number }) {
  const theme = useTheme();
  const { fill, border } = COLORS[status];

  return (
    <PopIn
      delay={order * 45}
      style={{
        width: DOT_SIZE,
        height: DOT_SIZE,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderRadius: radius.full,
        borderColor: theme[border],
        backgroundColor: fill && theme[fill],
      }}
    >
      {status === 'done' ? <Icon name="check" size={17} strokeWidth={3} color="textOnPrimary" /> : null}
      {status === 'missed' ? <Icon name="close" size={16} strokeWidth={3} color="textOnPrimary" /> : null}
      {status === 'today' ? (
        <View style={{ width: 8, height: 8, borderRadius: radius.full, backgroundColor: theme.primary }} />
      ) : null}
    </PopIn>
  );
}
