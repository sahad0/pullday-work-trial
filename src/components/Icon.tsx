import Svg, { Path } from 'react-native-svg';

import { useTheme, type ColorName } from '@/theme';
import { scale } from '@/utils/scale';

// Simple line icons on a 24 x 24 grid.
const PATHS = {
  sun: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M12 1.8v1M12 21.2v1M1.8 12h1M21.2 12h1M4.8 4.8l.7.7M18.5 18.5l.7.7M4.8 19.2l.7-.7M18.5 5.5l.7-.7',
  grid: 'M5.5 4h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-3a1.5 1.5 0 0 1-1.5-1.5v-3a1.5 1.5 0 0 1 1.5-1.5zM15.5 4h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-3a1.5 1.5 0 0 1-1.5-1.5v-3a1.5 1.5 0 0 1 1.5-1.5zM5.5 14h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-3a1.5 1.5 0 0 1-1.5-1.5v-3a1.5 1.5 0 0 1 1.5-1.5zM15.5 14h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-3a1.5 1.5 0 0 1-1.5-1.5v-3a1.5 1.5 0 0 1 1.5-1.5z',
  mail: 'M3 6h18v12H3zM3 7l9 7 9-7',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  eyeOff: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M4 3l16 18',
  alert: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7.5v5.5M12 16.4v.1',
  next: 'M3 12h18M15 6l6 6-6 6',
  arrowLeft: 'M20 12H4M11 5l-7 7 7 7',
  arrowUp: 'M12 20V4M5 11l7-7 7 7',
  arrowRight: 'M4 12h16M13 5l7 7-7 7',
  undo: 'M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
  search: 'M11 3.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15M16.5 16.5l4.5 4.5',
  sort: 'M3 6h18M3 12h18M3 18h18M8 4v4M16 10v4M8 16v4',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  close: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  settings:
    'M12 9.42a2.58 2.58 0 1 0 0 5.16 2.58 2.58 0 0 0 0 -5.16M18.36 14.58a1.42 1.42 0 0 0 .28 1.57l.05 .05a1.72 1.72 0 0 1 -2.43 2.43l-.05 -.05a1.42 1.42 0 0 0 -2.41 1.01V19.74a1.72 1.72 0 0 1 -3.44 0v-.08a1.42 1.42 0 0 0 -2.51 -1.01l-.05 .05a1.72 1.72 0 0 1 -2.43 -2.43l.05 -.05A1.42 1.42 0 0 0 4.34 13.72a1.72 1.72 0 0 1 0 -3.44a1.42 1.42 0 0 0 1.01 -2.43l-.05 -.05a1.72 1.72 0 0 1 2.43 -2.43l.05 .05A1.42 1.42 0 0 0 10.28 4.34V4.26a1.72 1.72 0 0 1 3.44 0v.08a1.42 1.42 0 0 0 2.43 1.01l.05 -.05a1.72 1.72 0 0 1 2.43 2.43l-.05 .05A1.42 1.42 0 0 0 19.66 10.28a1.72 1.72 0 0 1 0 3.44a1.42 1.42 0 0 0 -1.3 .86z',
};

export type IconName = keyof typeof PATHS;

type Props = {
  name: IconName;
  color?: ColorName;
  size?: number;
  strokeWidth?: number;
};

export function Icon({ name, color = 'textPrimary', size = 24, strokeWidth = 2 }: Props) {
  const theme = useTheme();

  return (
    <Svg width={scale(size)} height={scale(size)} viewBox="0 0 24 24">
      <Path
        d={PATHS[name]}
        stroke={theme[color]}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
