import { View } from 'react-native';

import { useTheme } from '@/theme';

import { FitText } from './FitText';
import { Sparkle } from './Shapes';

// Width divided by height of a graded card in its plastic case.
export const CARD_RATIO = 0.6;
export const PHOTO_CORNER = 0.04; // the round corner of a photo, as a part of its width

// A blank card. Shown when a picture is missing, still loading, or not known yet. With `name` it says which
// card it is.
export function BlankCard({ width, name }: { width: number; name?: string }) {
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
          borderRadius: width * PHOTO_CORNER,
          borderCurve: 'continuous',
          backgroundColor: theme.lavender,
        }}
      >
        <Sparkle width={width * 0.42} color="violet" />
        {name ? (
          <FitText variant="title" align="center" width={width * 0.76} maxLines={3}>
            {name}
          </FitText>
        ) : null}
      </View>
    </View>
  );
}
