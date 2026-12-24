import { View } from 'react-native';

import { Icon } from '@/components/Icon';
import { PopIn } from '@/components/PopIn';
import { radius, useTheme, type ColorName } from '@/theme';
import { scale } from '@/utils/scale';

import type { DayStatus } from './week';

export const DOT_SIZE = scale(28);

// The signs in a circle of DOT_SIZE. In a smaller circle they are smaller too, with a little thicker lines.
const SIGNS = { check: 17, close: 16, today: 8 };

const COLORS: Record<DayStatus, { fill?: ColorName; border: ColorName }> = {
  done: { fill: 'primary', border: 'primary' },
  today: { fill: 'background', border: 'primary' },
  missed: { fill: 'danger', border: 'danger' },
  empty: { border: 'violet' },
};

// One circle in the week row or in the saved cards row. `order` makes them pop in one by one.
export function Dot({ status, order, size = DOT_SIZE }: { status: DayStatus; order: number; size?: number }) {
  const theme = useTheme();
  const { fill, border } = COLORS[status];
  const part = size / DOT_SIZE;
  const strokeWidth = part < 1 ? 3.6 : 3;
  const today = SIGNS.today * part;

  return (
    <PopIn
      delay={order * 45}
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderRadius: radius.full,
        borderColor: theme[border],
        backgroundColor: fill && theme[fill],
      }}
    >
      {status === 'done' ? <Icon name="check" size={SIGNS.check * part} strokeWidth={strokeWidth} color="textOnPrimary" /> : null}
      {status === 'missed' ? <Icon name="close" size={SIGNS.close * part} strokeWidth={strokeWidth} color="textOnPrimary" /> : null}
      {status === 'today' ? (
        <View style={{ width: today, height: today, borderRadius: radius.full, backgroundColor: theme.primary }} />
      ) : null}
    </PopIn>
  );
}
