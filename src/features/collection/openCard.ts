import { router } from 'expo-router';
import { Keyboard, type HostInstance } from 'react-native';

import type { TileSizes } from './tile';
import type { BinderCard } from './useBinder';

type PictureSizes = Pick<TileSizes, 'width' | 'photoWidth' | 'photoTop'>;

const DOUBLE_TAP_MS = 500;
let lastOpenedAt = -Infinity; // The first tap always opens.
let tapped: BinderCard | undefined;

// The card of the tile that was tapped last, so its page can show it at once. Not looked up in the list:
// a new search can already have replaced that.
export const findTappedCard = (id: string) => (tapped?.id === id ? tapped : undefined);

// Opens the page of a card and tells it where the small picture is, so the card can fly from there.
// `tilt` is how the picture lies on its tile, in degrees.
export function openCard(
  card: BinderCard,
  tile: HostInstance | null,
  sizes: PictureSizes,
  tilt: number,
) {
  // A quick second tap, on this tile or the one beside it, must not open a second page.
  // Not Date.now(): that goes back when the phone's clock is set back, and then no card would open.
  const now = performance.now();
  if (now - lastOpenedAt < DOUBLE_TAP_MS) return;
  lastOpenedAt = now;
  tapped = card;
  Keyboard.dismiss(); // After a search it would stay open above the card.

  tile?.measure((_x, _y, drawnWidth, drawnHeight, pageX, pageY) => {
    // A pressed tile is drawn a little smaller, around its middle. The middle does not move, so the
    // real place of the tile is found from there.
    const realHeight = drawnHeight * (sizes.width / drawnWidth);
    const middleX = pageX + drawnWidth / 2;
    const middleY = pageY + drawnHeight / 2;

    router.navigate({
      pathname: '/card/[id]',
      params: {
        id: card.id,
        x: middleX - sizes.photoWidth / 2, // The picture is in the middle of its tile.
        y: middleY - realHeight / 2 + sizes.photoTop,
        width: sizes.photoWidth,
        tilt,
      },
    });
  });
}
