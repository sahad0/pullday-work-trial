import Svg, { Path } from 'react-native-svg';

import { useTheme, type ColorName } from '@/theme';
import { scale } from '@/utils/scale';

// Simple line icons on a 24 x 24 grid.
const PATHS = {
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  mail: 'M3 6h18v12H3zM3 7l9 7 9-7',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  eyeOff: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M4 3l16 18',
  alert: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7.5v5.5M12 16.4v.1',
};

export type IconName = keyof typeof PATHS;

type Props = {
  name: IconName;
  color?: ColorName;
  size?: number;
};

export function Icon({ name, color = 'textPrimary', size = 24 }: Props) {
  const theme = useTheme();

  return (
    <Svg width={scale(size)} height={scale(size)} viewBox="0 0 24 24">
      <Path
        d={PATHS[name]}
        stroke={theme[color]}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
