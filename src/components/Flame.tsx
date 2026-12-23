import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme';

export const FLAME_BOX = { width: 310, height: 368 };
export const FLAME_OUTER =
  'M167 0C195 62 310 128 310 234C310 318 245 368 155 368C60 368 0 312 0 236C0 165 48 118 100 91C88 125 98 155 122 155C158 155 180 100 167 0Z';
export const FLAME_CORE =
  'M172 213C165 245 170 275 195 275C222 275 227 240 220 208C248 230 264 252 264 283C264 323 233 349 195 349C155 349 125 322 125 285C125 253 145 230 172 213Z';

export function Flame({ size }: { size: number }) {
  const theme = useTheme();
  const { width, height } = FLAME_BOX;

  return (
    <Svg width={size} height={(size * height) / width} viewBox={`0 0 ${width} ${height}`}>
      <Path d={FLAME_OUTER} fill={theme.flame} />
      <Path d={FLAME_CORE} fill={theme.flameCore} />
    </Svg>
  );
}
