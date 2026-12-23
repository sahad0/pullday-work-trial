import Svg, { Circle, Path, Rect } from 'react-native-svg';

import type { Rarity } from '@/api/contract';
import { useTheme, type ColorName } from '@/theme';

const DEPTH = 13; // how far the darker copy is below the face
const STAR =
  'M0 -226Q74.58 -74.58 226 0Q74.58 74.58 0 226Q-74.58 74.58 -226 0Q-74.58 -74.58 0 -226Z';

type Props = { rarity: Rarity; size: number; face: ColorName; edge: ColorName };

// The giant shape behind the card: a star for holo, a diamond for rare and a circle for common.
export function RarityShape({ rarity, size, face, edge }: Props) {
  const theme = useTheme();

  return (
    // The point 0,0 is the middle.
    <Svg width={size} height={size} viewBox="-240 -240 480 480">
      <Figure rarity={rarity} y={DEPTH} color={theme[edge]} />
      <Figure rarity={rarity} y={0} color={theme[face]} />
    </Svg>
  );
}

function Figure({ rarity, y, color }: { rarity: Rarity; y: number; color: string }) {
  if (rarity === 'holo') {
    return (
      <Path
        d={STAR}
        transform={`translate(0 ${y}) rotate(20)`}
        fill={color}
        stroke={color} // Makes the points round.
        strokeWidth={22}
        strokeLinejoin="round"
      />
    );
  }
  if (rarity === 'rare') {
    return (
      <Rect
        x={-141}
        y={-141}
        width={282}
        height={282}
        rx={34}
        transform={`translate(0 ${y}) rotate(45)`}
        fill={color}
      />
    );
  }
  return <Circle cx={0} cy={y} r={156} fill={color} />;
}
