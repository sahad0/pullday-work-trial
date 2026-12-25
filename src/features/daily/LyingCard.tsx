import type { ReactNode } from 'react';
import { View } from 'react-native';

import { CORNER } from '@/components/CardBack';
import { useTheme } from '@/theme';

import { CORNER_TILT } from './posterLayout';

// Tilted, with a shadow darker than that of other cards, because this one lies on a strong colour. The tilt is here
// and not around the button: openCard measures the button, and that must be straight.
export function LyingCard({
  width,
  height,
  children,
}: {
  width: number;
  height: number;
  children: ReactNode;
}) {
  const theme = useTheme();

  return (
    <View style={{ transform: [{ rotate: `${CORNER_TILT}deg` }] }}>
      <View
        style={{
          position: 'absolute',
          top: width * 0.05,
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
