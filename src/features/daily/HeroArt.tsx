import type { ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme, type ColorName } from '@/theme';
import { scale } from '@/utils/scale';

// Drawn on a screen 412 wide. Everything here is a part of the real width.
const DESIGN_WIDTH = 412;
const ART_HEIGHT = 340;
const RAYS_ABOVE = 30; // The rays start this much above the cards, next to the text.

// `unit` is one dp of the design on this screen.
type Props = { color?: ColorName; children: (unit: number) => ReactNode };

// Decoration: a large shape with cards on it. The bottom is cut off above the button.
export function HeroArt({ color = 'accent', children }: Props) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const unit = width / DESIGN_WIDTH;
  const art = {
    width,
    height: ART_HEIGHT * unit,
    viewBox: `0 0 ${DESIGN_WIDTH} ${ART_HEIGHT}`,
    style: { position: 'absolute', top: -RAYS_ABOVE * unit } as const,
  };
  // A stroke in the same colour rounds the corners.
  const flat = (name: ColorName) => ({ fill: theme[name], stroke: theme[name], strokeLinejoin: 'round' }) as const;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ flex: 1, minHeight: scale(190) }}
    >
      <Svg {...art}>
        <Path
          d="M347 16L368 21.5 343 66 329 61zM393 10L420-2V34L376 70 363 65zM420 59L395 79 393.5 97 398 98 420 84zM420 102L407 109 406.5 113 409 116.5 420 117z"
          {...flat('accent')}
          strokeWidth={3}
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', alignItems: 'center' }]}>
        <Svg {...art}>
          <Path d="M13 105L228 89 420 145V238L285 333H131L-6 219V160z" {...flat(color)} strokeWidth={6} />
        </Svg>
        {children(unit)}
      </View>
    </View>
  );
}
