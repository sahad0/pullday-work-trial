import { typography } from '@/theme';
import { scale } from '@/utils/scale';

// Sizes measured on the design, where a tile is 128 wide. Everything in a tile follows its width.
export const COLUMNS = 3;
export const GRID_SIDE = scale(14);
const DESIGN_WIDTH = 128;
const DESIGN_IMAGE_WIDTH = 78;

export function tileSizes(width: number) {
  const unit = width / DESIGN_WIDTH;
  return {
    unit,
    imageWidth: DESIGN_IMAGE_WIDTH * unit,
    imageTop: 9 * unit,
    artHeight: 146 * unit, // The coloured page behind the card. The name starts below it.
    pageSide: 5 * unit, // The empty space left and right of that page.
    pageRadius: 14 * unit,
  };
}

// Room for a name of two lines, also when the name is short, so every tile has the same height.
// Without the maxScale of the text: Android limits the letters with it, but not the height of a line.
export function tileTextHeight(fontScale: number) {
  return Math.ceil(2 * typography.label.lineHeight * fontScale);
}
