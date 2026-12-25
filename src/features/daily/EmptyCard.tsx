import { View } from 'react-native';

import { CARD_RATIO } from '@/components/BlankCard';
import { CORNER, LINE } from '@/components/CardBack';
import { CardEdge } from '@/components/ThickCard';
import { useTheme } from '@/theme';

type Props = { width: number; x: number; y: number; angle: number; screenWidth: number };

// A blank card on the soft poster, in the place of the card in front. x is the distance of its middle from the
// middle of the screen, y is its top.
export function EmptyCard({ width, x, y, angle, screenWidth }: Props) {
  const theme = useTheme();

  return (
    <View
      style={{
        position: 'absolute',
        left: screenWidth / 2 + x - width / 2,
        top: y,
        transform: [{ rotate: `${angle}deg` }],
      }}
    >
      <CardEdge width={width} edge="borderEdge">
        <View
          style={{
            width,
            aspectRatio: CARD_RATIO,
            borderWidth: width * LINE,
            borderRadius: width * CORNER,
            borderCurve: 'continuous',
            borderColor: theme.borderEdge,
            backgroundColor: theme.surface,
          }}
        />
      </CardEdge>
    </View>
  );
}
