import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { useTheme, type ColorName } from '@/theme';

// Decoration only. Plain paths, so they are cheap to draw.

type Props = { width: number; color?: ColorName };

export function Blob({ width, height = width * 0.8, color = 'lavender' }: Props & { height?: number | '100%' }) {
  const theme = useTheme();

  return (
    <Svg width={width} height={height} viewBox="0 0 400 320" preserveAspectRatio="none">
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
    <Svg width={width} height={width * 1.15} viewBox="0 0 40 46">
      <Path d="M20 0L24.6 15.5Q25.4 18.3 28 19L40 23 28 27Q25.4 27.7 24.6 30.5L20 46 15.4 30.5Q14.6 27.7 12 27L0 23 12 19Q14.6 18.3 15.4 15.5z" fill={theme[color]} />
    </Svg>
  );
}

// The wide soft arc behind the streak: stronger on the left, and faded out at the bottom.
export function Arch({ width }: { width: number }) {
  const theme = useTheme();

  return (
    <Svg width={width} height={(width * 230) / 412} viewBox="0 0 412 230">
      <Defs>
        <LinearGradient id="side" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0.3" stopColor={theme.lavender} />
          <Stop offset="1" stopColor={theme.lavender} stopOpacity={0.55} />
        </LinearGradient>
        <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={theme.background} stopOpacity={0} />
          <Stop offset="1" stopColor={theme.background} />
        </LinearGradient>
      </Defs>
      <Path d="M0 230V117A243 243 0 0 1 412 109V230z" fill="url(#side)" />
      <Path d="M0 140h412v90H0z" fill="url(#fade)" />
    </Svg>
  );
}
