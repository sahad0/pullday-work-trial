import type { SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { PopIn } from '@/components/PopIn';
import { SPARKLE, SPARKLE_SIZE } from '@/components/Shapes';
import { middleAt } from '@/features/onboarding/Page';
import { useTheme } from '@/theme';

import { KEY } from './keyLook';
import { ShownAtRest } from './ShownAtRest';

// In the units of the star's own drawing, see SPARKLE_SIZE.
const LINE = 5;
const EDGE = 3;
const BOX = {
  x: -LINE / 2,
  y: -LINE / 2,
  width: SPARKLE_SIZE.width + LINE,
  height: SPARKLE_SIZE.height + LINE + EDGE,
};
const SCALE = 1.35;
const TILT = 12;

// The sticker for a right guess, on the upper right corner of the lifted key. `keyX` is the left side of that key.
// It lies on the page and not in the key: a key is cut off at its edges, and the next key would cover it.
export function KeyStar({ keyX, atRest }: { keyX: number; atRest: SharedValue<number> }) {
  const theme = useTheme();
  const line = { strokeWidth: LINE, strokeLinejoin: 'round' } as const;
  const width = BOX.width * SCALE;
  const height = BOX.height * SCALE;

  return (
    <ShownAtRest
      atRest={atRest}
      style={middleAt(keyX + KEY.width - 10, 4 - KEY.lift, width, height, TILT)}
    >
      <PopIn>
        <Svg width={width} height={height} viewBox={`${BOX.x} ${BOX.y} ${BOX.width} ${BOX.height}`}>
          <Path
            d={SPARKLE}
            y={EDGE}
            fill={theme.primaryEdge}
            stroke={theme.primaryEdge}
            {...line}
          />
          <Path d={SPARKLE} fill={theme.primary} stroke={theme.primary} {...line} />
          <Path d={SPARKLE} fill={theme.accent} />
        </Svg>
      </PopIn>
    </ShownAtRest>
  );
}
