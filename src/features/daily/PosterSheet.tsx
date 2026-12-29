import { useWindowDimensions, View } from 'react-native';

import { useTheme, type ColorName } from '@/theme';
import { DESIGN_WIDTH } from '@/utils/scale';

import { POSTER_TILT } from './posterLayout';

// Yellow while a pull is waiting, violet when the day is done, and soft while Today loads. Page has the colour
// of the page: on the page of a card it cuts off the poster above it, with the same slope.
const COLORS = {
  yellow: { face: 'accent', circle: 'accentTint' },
  violet: { face: 'primary', circle: 'primaryTint' },
  soft: { face: 'border', circle: 'surfaceMuted' },
  page: { face: 'background', circle: 'background' },
} satisfies Record<string, { face: ColorName; circle: ColorName }>;

export type PosterColor = keyof typeof COLORS;

// The tilted shape of a poster. Much larger than the screen, so only its top edge is seen. It turns around
// the middle of that edge. Without `height` it goes down to the end of the view it is in.
export function PosterSheet({
  color,
  edge,
  height,
}: {
  color: PosterColor;
  edge: number;
  height?: number;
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
        ...(height === undefined ? { bottom: -width } : { height: height + width }),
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
