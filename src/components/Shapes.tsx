import Svg, { Path } from 'react-native-svg';

import { useTheme, type ColorName } from '@/theme';

// Decoration only. Plain paths, so they are cheap to draw.

type Props = { width: number; color?: ColorName };

export function Blob({ width, color = 'lavender' }: Props) {
  const theme = useTheme();

  return (
    <Svg width={width} height={width * 0.8} viewBox="0 0 400 320">
      <Path
        d="M14 200C-4 96 78 6 204 6s202 82 184 186-92 124-190 122S30 294 14 200z"
        fill={theme[color]}
      />
    </Svg>
  );
}

// Three chunky rays that fan out to the top right.
export function Burst({ width, color = 'accent' }: Props) {
  const theme = useTheme();

  return (
    <Svg width={width} height={width} viewBox="0 0 100 100">
      <Path
        d="M14 58L30 10l15 6L22 61zM30 68L78 30l9 13L35 75zM36 84l54-7 1 16-54-1z"
        fill={theme[color]}
        stroke={theme[color]}
        strokeWidth={6}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

// The star of the app, and the size of its drawing.
export const SPARKLE_SIZE = { width: 40, height: 46 };
export const SPARKLE =
  'M20 0L24.6 15.5Q25.4 18.3 28 19L40 23 28 27Q25.4 27.7 24.6 30.5L20 46 15.4 30.5Q14.6 27.7 12 27L0 23 12 19Q14.6 18.3 15.4 15.5z';

export function Sparkle({ width, color = 'textOnPrimary' }: Props) {
  const theme = useTheme();

  return (
    <Svg
      width={width}
      height={(width * SPARKLE_SIZE.height) / SPARKLE_SIZE.width}
      viewBox={`0 0 ${SPARKLE_SIZE.width} ${SPARKLE_SIZE.height}`}
    >
      <Path d={SPARKLE} fill={theme[color]} />
    </Svg>
  );
}
