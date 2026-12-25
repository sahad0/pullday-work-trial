import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ServerCard } from '@/api/types';
import { useTheme } from '@/theme';
import { formatCardName } from '@/utils/format';

import { BlankCard, CARD_RATIO, PHOTO_CORNER } from './BlankCard';
import { usePhotoRetry } from './usePhotoRetry';

type Props = {
  card: Pick<ServerCard, 'id' | 'cardName' | 'thumbUrl'> &
    Partial<Pick<ServerCard, 'largeUrl' | 'placeholder'>>;
  width: number;
  size?: 'thumb' | 'large';
  decorative?: boolean; // the parent already says the name to a screen reader
  onDisplay?: () => void; // the photo is on the screen
  // For a photo on a coloured card: that card shows while it loads, and this is on top when there is no photo.
  fallback?: ReactNode;
};

// The space never changes when a photo is slow or broken: something is always behind it.
export function CardImage({
  card,
  width,
  size = 'thumb',
  decorative = false,
  onDisplay,
  fallback,
}: Props) {
  const large = size === 'large';
  const url = large ? card.largeUrl : card.thumbUrl;
  const { showPhoto, onError } = usePhotoRetry(url);
  const shape = { borderRadius: width * PHOTO_CORNER, borderCurve: 'continuous' } as const;

  return (
    <View
      accessible={!decorative}
      accessibilityRole="image"
      accessibilityLabel={decorative ? undefined : formatCardName(card.cardName)}
      style={{ width, aspectRatio: CARD_RATIO }}
    >
      {fallback === undefined ? (
        <Behind
          width={width}
          blank={large || !showPhoto}
          name={large && !showPhoto ? formatCardName(card.cardName) : undefined}
        />
      ) : null}
      {fallback !== undefined && !showPhoto ? fallback : null}
      {showPhoto ? (
        <Image
          source={url}
          placeholder={card.placeholder ? { thumbhash: card.placeholder } : undefined}
          recyclingKey={card.id}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={large ? 150 : 0}
          onDisplay={onDisplay}
          onError={onError}
          style={[StyleSheet.absoluteFill, shape]}
        />
      ) : null}
    </View>
  );
}

// A large card has no name next to it, so without its photo the blank card says it.
function Behind({ width, blank, name }: { width: number; blank: boolean; name?: string }) {
  const theme = useTheme();

  if (blank) return <BlankCard width={width} name={name} />;
  // The blank card has an SVG, which is too slow behind every photo of a long grid.
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        {
          borderRadius: width * PHOTO_CORNER,
          borderCurve: 'continuous',
          backgroundColor: theme.violet,
        },
      ]}
    />
  );
}
