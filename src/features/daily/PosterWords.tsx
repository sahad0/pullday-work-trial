import { StyleSheet, View } from 'react-native';

import { Word } from '@/features/onboarding/Word';

import { POSTER_TILT, type Line } from './posterLayout';

type Props = {
  lines: Line[];
  spoken?: string; // all lines as one text for a screen reader. Without it every line is read by itself.
  isHeader?: boolean;
};

// The giant words of a poster, tilted like the poster itself.
export function PosterWords({ lines, spoken, isHeader = false }: Props) {
  return (
    <View
      accessible={spoken !== undefined}
      accessibilityLabel={spoken}
      accessibilityRole={isHeader ? 'header' : undefined}
      style={StyleSheet.absoluteFill}
    >
      {lines.map(({ text, size, x, y, color }) => (
        <Word
          key={text}
          size={size}
          color={color}
          style={{
            transform: [{ translateX: x }, { translateY: y }, { rotate: `${POSTER_TILT}deg` }],
          }}
        >
          {text}
        </Word>
      ))}
    </View>
  );
}
