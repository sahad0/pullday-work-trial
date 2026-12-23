import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ServerCard } from '@/api/types';
import { useTheme } from '@/theme';
import { formatCardName } from '@/utils/format';

import { BlankCard, CARD_RATIO } from './BlankCard';

type Props = {
  card: Pick<ServerCard, 'id' | 'cardName' | 'thumbUrl'> & Partial<Pick<ServerCard, 'largeUrl' | 'placeholder'>>;
  width: number;
  size?: 'thumb' | 'large';
  decorative?: boolean; // the parent already says the name to a screen reader
  onDisplay?: () => void; // the photo is on the screen
};

// The space never changes when a photo is slow or broken: something is always behind it.
export function CardImage({ card, width, size = 'thumb', decorative = false, onDisplay }: Props) {
  const theme = useTheme();
  const large = size === 'large';
  const url = large ? card.largeUrl : card.thumbUrl;
  // Keeps the url and not just "failed", so a recycled list row starts fresh with its next card.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showPhoto = Boolean(url) && url !== failedUrl;
  const shape = { borderRadius: width * 0.04, borderCurve: 'continuous' } as const;

  return (
    <View
      accessible={!decorative}
      accessibilityRole="image"
      accessibilityLabel={decorative ? undefined : formatCardName(card.cardName)}
      style={{ width, aspectRatio: CARD_RATIO }}
    >
      {large || !showPhoto ? (
        <BlankCard width={width} />
      ) : (
        // The blank card has an SVG, which is too slow behind every photo of a long grid.
        <View style={[StyleSheet.absoluteFill, shape, { backgroundColor: theme.violet }]} />
      )}
      {showPhoto ? (
        <Image
          source={url}
          placeholder={card.placeholder ? { thumbhash: card.placeholder } : undefined}
          recyclingKey={card.id}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={large ? 150 : 0}
          onDisplay={onDisplay}
          onError={() => setFailedUrl(url ?? null)}
          style={[StyleSheet.absoluteFill, shape]}
        />
      ) : null}
    </View>
  );
}
