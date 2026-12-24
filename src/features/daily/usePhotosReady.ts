import { Image } from 'expo-image';
import { useEffect } from 'react';

import type { ServerCard } from '@/api/types';

// Downloads the photos of the cards that are not sorted yet, once, so no card comes up blank.
export function usePhotosReady(cards: ServerCard[], answered: number) {
  useEffect(() => {
    const urls = cards.slice(answered).flatMap(({ largeUrl }) => largeUrl ?? []);
    if (urls.length > 0) Image.prefetch(urls, 'disk');
  }, []);
}
