import { onlineManager } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ServerCard } from '@/api/types';
import { useTheme } from '@/theme';
import { formatCardName } from '@/utils/format';

import { BlankCard, CARD_RATIO, PHOTO_CORNER } from './BlankCard';

type Props = {
  card: Pick<ServerCard, 'id' | 'cardName' | 'thumbUrl'> & Partial<Pick<ServerCard, 'largeUrl' | 'placeholder'>>;
  width: number;
  size?: 'thumb' | 'large';
  decorative?: boolean; // the parent already says the name to a screen reader
  onDisplay?: () => void; // the photo is on the screen
  // For a photo on a coloured card: that card shows while it loads, and this is on top when there is no photo.
  fallback?: ReactNode;
};

// The space never changes when a photo is slow or broken: something is always behind it.
export function CardImage({ card, width, size = 'thumb', decorative = false, onDisplay, fallback }: Props) {
  const large = size === 'large';
  const url = large ? card.largeUrl : card.thumbUrl;
  // Keeps the url and not just "failed", so a recycled list row starts fresh with its next card.
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showPhoto = Boolean(url) && url !== failedUrl;
  const shape = { borderRadius: width * PHOTO_CORNER, borderCurve: 'continuous' } as const;

  // Tries again when the internet comes back. Only a photo that failed listens.
  useEffect(() => {
    if (!failedUrl) return;
    return onlineManager.subscribe((online) => {
      if (online) setFailedUrl(null);
    });
  }, [failedUrl]);

  return (
    <View
      accessible={!decorative}
      accessibilityRole="image"
      accessibilityLabel={decorative ? undefined : formatCardName(card.cardName)}
      style={{ width, aspectRatio: CARD_RATIO }}
    >
      {fallback === undefined ? <Behind width={width} blank={large || !showPhoto} /> : null}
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
          onError={() => setFailedUrl(url ?? null)}
          style={[StyleSheet.absoluteFill, shape]}
        />
      ) : null}
    </View>
  );
}

function Behind({ width, blank }: { width: number; blank: boolean }) {
  const theme = useTheme();

  if (blank) return <BlankCard width={width} />;
  // The blank card has an SVG, which is too slow behind every photo of a long grid.
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        { borderRadius: width * PHOTO_CORNER, borderCurve: 'continuous', backgroundColor: theme.violet },
      ]}
    />
  );
}
