import { useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Word } from '@/features/onboarding/Word';
import { useTheme } from '@/theme';
import { DESIGN_WIDTH } from '@/utils/scale';

import { CARD_TILT, doneLayout, MIN_HEIGHT, type DoneLayout, type Line } from './doneLayout';
import { SlideUp } from './SlideUp';

type Props = {
  lines: (layout: DoneLayout) => Line[];
  spoken: string; // all lines as one text for a screen reader
  corner: (width: number) => ReactNode; // the card that lies on the corner
};

// The huge violet card of a finished day. It fills the room down to the tab bar, also behind the button.
export function DoneCard({ lines, spoken, corner }: Props) {
  const { width } = useWindowDimensions();
  const [height, setHeight] = useState(0); // Measured, because the title above it grows with the font size.
  const layout = doneLayout(width, height);

  return (
    <View
      onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
      style={{ flex: 1, minHeight: MIN_HEIGHT, overflow: 'hidden' }}
    >
      {height > 0 ? (
        <SlideUp distance={height}>
          <VioletCard edge={layout.edge} height={height} />
          <View accessible accessibilityLabel={spoken} style={StyleSheet.absoluteFill}>
            {lines(layout).map(({ text, size, x, y, color }) => (
              <Word
                key={text}
                size={size}
                color={color}
                style={{ transform: [{ translateX: x }, { translateY: y }, { rotate: `${CARD_TILT}deg` }] }}
              >
                {text}
              </Word>
            ))}
          </View>
          <View style={{ position: 'absolute', left: layout.corner.left, top: layout.corner.top }}>
            {corner(layout.corner.width)}
          </View>
        </SlideUp>
      ) : null}
    </View>
  );
}

// Much larger than the screen, so only its top edge is seen. It turns around the middle of that edge.
function VioletCard({ edge, height }: { edge: number; height: number }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const unit = width / DESIGN_WIDTH;
  const circle = 471 * unit;

  return (
    <View
      style={{
        position: 'absolute',
        left: -width / 2,
        top: edge,
        width: width * 2,
        height: height + width,
        transformOrigin: 'top',
        transform: [{ rotate: `${CARD_TILT}deg` }],
        overflow: 'hidden',
        backgroundColor: theme.primary,
      }}
    >
      <View
        style={{
          position: 'absolute',
          left: 22 * unit,
          top: -228 * unit,
          width: circle,
          height: circle,
          borderRadius: circle / 2,
          backgroundColor: theme.primaryTint,
        }}
      />
    </View>
  );
}
