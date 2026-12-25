import { useWindowDimensions, View } from 'react-native';

import { useTheme, type ColorName } from '@/theme';
import { DESIGN_WIDTH } from '@/utils/scale';

import { POSTER_TILT } from './posterLayout';

// Yellow while a pull is waiting, violet when the day is done, and soft while Today loads.
const COLORS = {
  yellow: { face: 'accent', circle: 'accentTint' },
  violet: { face: 'primary', circle: 'primaryTint' },
  soft: { face: 'border', circle: 'surfaceMuted' },
} satisfies Record<string, { face: ColorName; circle: ColorName }>;

export type PosterColor = keyof typeof COLORS;

// The tilted shape of a poster. Much larger than the screen, so only its top edge is seen. It turns around
// the middle of that edge.
export function PosterSheet({
  color,
  edge,
  height,
}: {
  color: PosterColor;
  edge: number;
  height: number;
}) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const { face, circle } = COLORS[color];
  const unit = width / DESIGN_WIDTH;
  const circleSize = 471 * unit;

  return (
    <View
      style={{
        position: 'absolute',
        left: -width / 2,
        top: edge,
        width: width * 2,
        height: height + width,
        transformOrigin: 'top',
        transform: [{ rotate: `${POSTER_TILT}deg` }],
        overflow: 'hidden',
        backgroundColor: theme[face],
      }}
    >
      <View
        style={{
          position: 'absolute',
          left: 22 * unit,
          top: -228 * unit,
          width: circleSize,
          height: circleSize,
          borderRadius: circleSize / 2,
          backgroundColor: theme[circle],
        }}
      />
    </View>
  );
}
