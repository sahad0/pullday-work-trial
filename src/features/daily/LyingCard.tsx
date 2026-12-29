import type { ReactNode } from 'react';
import { View } from 'react-native';

import { CORNER } from '@/components/CardBack';
import { useTheme } from '@/theme';

import { CORNER_TILT } from './posterLayout';

// The room the shadow needs around the card, as a part of its width.
const SHADOW_ROOM = 0.5;

// Tilted, with a shadow darker than that of other cards, because this one lies on a strong colour. The tilt is here
// and not around the button: openCard measures the button, and that must be straight.
// `asPicture`: drawn once and kept, for a page that scrolls. Android cuts out a tilted round card again for each
// frame, and that is slow.
export function LyingCard({
  width,
  height,
  asPicture = false,
  children,
}: {
  width: number;
  height: number;
  asPicture?: boolean;
  children: ReactNode;
}) {
  const theme = useTheme();
  const room = asPicture ? width * SHADOW_ROOM : 0;

  return (
    <View
      renderToHardwareTextureAndroid={asPicture}
      style={{ margin: -room, padding: room, transform: [{ rotate: `${CORNER_TILT}deg` }] }}
    >
      <View
        style={{
          position: 'absolute',
          left: room,
          top: room + width * 0.05,
          width,
          height,
          borderRadius: width * CORNER,
          boxShadow: `0px ${width * 0.11}px ${width * 0.2}px ${theme.deepShadow}`,
        }}
      />
      {children}
    </View>
  );
}
