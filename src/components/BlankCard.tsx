import { View } from 'react-native';

import { useTheme } from '@/theme';

import { Sparkle } from './Shapes';

// Width divided by height of a graded card in its plastic case.
export const CARD_RATIO = 0.6;

// A blank card. Shown when a picture is missing, still loading, or not known yet.
export function BlankCard({ width }: { width: number }) {
  const theme = useTheme();

  return (
    <View
      style={{
        width,
        aspectRatio: CARD_RATIO,
        padding: width * 0.06,
        borderRadius: width * 0.06,
        borderCurve: 'continuous',
        backgroundColor: theme.violet,
      }}
    >
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: width * 0.04,
          borderCurve: 'continuous',
          backgroundColor: theme.lavender,
        }}
      >
        <Sparkle width={width * 0.42} color="violet" />
      </View>
    </View>
  );
}
