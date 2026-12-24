import { onlineManager, useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useEffect } from 'react';

import type { ServerDaily } from '@/api/types';
import { useToday } from '@/utils/today';

import { dailyQuery } from './useDaily';

const photosOf = ({ cards }: ServerDaily) => cards.flatMap(({ largeUrl }) => largeUrl ?? []);

// Downloads the photos of today as soon as the cards are known, so the challenge can be done
// offline. `select` gives the same list until the cards change, so this runs once for each day.
export function usePhotosReady() {
  const { data: photos } = useQuery({ ...dailyQuery(useToday()), select: photosOf });

  useEffect(() => {
    if (!photos) return;
    const download = async () => {
      if (!onlineManager.isOnline()) return;
      // A photo that is already on the phone is not downloaded again.
      if (photos.length > 0) await Image.prefetch(photos, 'disk');
    };
    download();
    return onlineManager.subscribe(download);
  }, [photos]);
}
