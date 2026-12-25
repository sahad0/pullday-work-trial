import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { PHOTO_CORNER } from '@/components/BlankCard';
import { FrameBack, frameWidthFor } from '@/components/CardFrame';
import { CardImage } from '@/components/CardImage';
import { usePhotoRetry } from '@/components/usePhotoRetry';
import { cardColors, MISSING_VEIL, useTheme } from '@/theme';

import type { KnownCard } from './useCard';

type Props = {
  card: KnownCard;
  largeUrl?: string | null;
  missing: boolean;
  width: number;
  onDisplay: () => void; // the small picture is on the screen
};

// The small picture the binder already downloaded, then the large one on top. If one fails to load, the
// layer below it is what the user sees.
export function CardPhoto({ card, largeUrl, missing, width, onDisplay }: Props) {
  const theme = useTheme();
  const large = usePhotoRetry(largeUrl);
  const { id, cardName, thumbUrl, rarity } = card;
  const colors = cardColors(rarity, !missing);
  const shape = [
    StyleSheet.absoluteFill,
    { borderRadius: width * PHOTO_CORNER, borderCurve: 'continuous' },
  ] as const;

  return (
    <View>
      {/* Real grey, which is too slow for the many tiles of the binder. */}
      <View style={missing ? { filter: 'grayscale(1)' } : undefined}>
        <CardImage
          card={{ id, cardName, thumbUrl }}
          width={width}
          decorative
          onDisplay={onDisplay}
          fallback={<FrameBack width={frameWidthFor(width)} back={colors.back} />}
        />
        {large.showPhoto ? (
          <Image
            source={largeUrl}
            contentFit="cover"
            transition={150}
            accessible={false}
            onError={large.onError}
            style={shape}
          />
        ) : null}
      </View>
      {missing ? (
        <View style={[shape, { backgroundColor: theme[colors.face], opacity: MISSING_VEIL }]} />
      ) : null}
    </View>
  );
}
