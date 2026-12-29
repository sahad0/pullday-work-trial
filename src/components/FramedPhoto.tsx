import { StyleSheet, View } from 'react-native';

import type { ServerCard } from '@/api/types';
import { cardColors, MISSING_VEIL, useTheme } from '@/theme';

import { PHOTO_CORNER } from './BlankCard';
import { CardFrame, FrameBack, frameSizes } from './CardFrame';
import { CardImage } from './CardImage';

type Props = {
  card: Pick<ServerCard, 'id' | 'cardName' | 'rarity' | 'thumbUrl'>;
  owned: boolean;
  width: number; // of the thick card
};

// The small photo of a card on its thick card, for the binder and for the set of a card. A card the user does
// not have is pale.
export function FramedPhoto({ card, owned, width }: Props) {
  const theme = useTheme();
  const colors = cardColors(card.rarity, owned);
  const { photoWidth } = frameSizes(width);

  return (
    <CardFrame width={width} colors={colors}>
      <CardImage
        card={card}
        width={photoWidth}
        decorative
        fallback={<FrameBack width={width} back={colors.back} />}
      />
      {owned ? null : (
        // A layer over the picture. A real greyscale filter is too slow for a long list.
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: theme[colors.face],
              opacity: MISSING_VEIL,
              borderRadius: photoWidth * PHOTO_CORNER,
            },
          ]}
        />
      )}
    </CardFrame>
  );
}
