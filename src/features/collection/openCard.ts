import { router } from 'expo-router';
import { Keyboard, type HostInstance } from 'react-native';

import { tileSizes } from './tile';

const DOUBLE_TAP_MS = 500;
let lastOpenedAt = 0;

// Opens the page of a card and tells it where the small picture is, so the card can fly from there.
// `width` is the width of the tile.
export function openCard(id: string, tile: HostInstance | null, width: number) {
  // A quick second tap, on this tile or the one beside it, must not open a second page.
  if (Date.now() - lastOpenedAt < DOUBLE_TAP_MS) return;
  lastOpenedAt = Date.now();
  Keyboard.dismiss(); // After a search it would stay open above the card.

  const { imageWidth, imageTop } = tileSizes(width);
  tile?.measure((_x, _y, drawnWidth, drawnHeight, pageX, pageY) => {
    // A pressed tile is drawn a little smaller, around its middle. The middle does not move, so the
    // real place of the tile is found from there.
    const realHeight = drawnHeight * (width / drawnWidth);
    const middleX = pageX + drawnWidth / 2;
    const middleY = pageY + drawnHeight / 2;

    router.navigate({
      pathname: '/card/[id]',
      params: {
        id,
        x: middleX - imageWidth / 2, // The picture is in the middle of its tile.
        y: middleY - realHeight / 2 + imageTop,
        width: imageWidth,
      },
    });
  });
}
