import { Icon } from '@/components/Icon';
import { PopIn, POP_STEP_MS } from '@/components/PopIn';
import { radius, useTheme } from '@/theme';
import { scale } from '@/utils/scale';

const SIZE = scale(28);

// One circle in the row of saved cards. `order` makes them pop in one by one.
export function Dot({ done, order }: { done: boolean; order: number }) {
  const theme = useTheme();

  return (
    <PopIn
      delay={order * POP_STEP_MS}
      style={{
        width: SIZE,
        height: SIZE,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderRadius: radius.full,
        borderColor: done ? theme.primary : theme.violet,
        backgroundColor: done ? theme.primary : undefined,
      }}
    >
      {done ? <Icon name="check" size={17} strokeWidth={3} color="textOnPrimary" /> : null}
    </PopIn>
  );
}
