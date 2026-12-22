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

// A hand-drawn line, for under a headline.
export function Underline({ width, color = 'accent' }: Props) {
  const theme = useTheme();

  return (
    <Svg width={width} height={width * 0.09} viewBox="0 0 200 18">
      <Path d="M3 12C60 3 130 1 196 4c4 0 4 5 0 5-62-1-120 1-190 9-5 0-7-5-3-6z" fill={theme[color]} />
    </Svg>
  );
}

export function Sparkle({ width, color = 'textOnPrimary' }: Props) {
  const theme = useTheme();

  return (
    <Svg width={width} height={width} viewBox="0 0 40 40">
      <Path d="M20 0q3 17 20 20-17 3-20 20-3-17-20-20 17-3 20-20" fill={theme[color]} />
    </Svg>
  );
}
