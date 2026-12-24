import { frameSizes } from '@/components/CardFrame';
import { TEXT_MARGIN } from '@/features/daily/layout';
import { scale } from '@/utils/scale';

export const GRID_SIDE = scale(14);
// The grid starts closer to the edge than the text, so the text adds this. The logo then does not move
// between Today and the binder.
export const HEADER_SIDE = TEXT_MARGIN - GRID_SIDE;

// Sizes measured on the design, for a tile this `wide`. Everything in a tile follows its real width.
const DESIGN = {
  columns: 2,
  wide: 192,
  frame: 172, // the width of the thick card
  top: 8, // the space above it
  name: 19, // font sizes
  rarity: 14.5,
  tilts: [-1.6, 1.4, 1.2, -1.4], // of the card, in degrees, one tile after the other
};

const MAX_TEXT = 1.4; // how far the font size of the phone can enlarge the text of a tile
export const NAME_LINES = 2; // Every tile keeps this room.

export type TileSizes = ReturnType<typeof tileSizes>;

// Every tile has the same height, also when its name is short.
export function tileSizes(screenWidth: number, fontScale: number) {
  const width = (screenWidth - GRID_SIDE * 2) / DESIGN.columns;
  const unit = width / DESIGN.wide;
  const text = unit * Math.min(fontScale, MAX_TEXT);

  const frameWidth = DESIGN.frame * unit;
  const frame = frameSizes(frameWidth);
  const top = DESIGN.top * unit;
  const nameTop = top + frame.height + frame.depth + 4 * unit;
  const nameLine = DESIGN.name * text * 1.3;
  const rarityLine = DESIGN.rarity * text * 1.35;

  return {
    columns: DESIGN.columns,
    tilts: DESIGN.tilts,
    width,
    height: nameTop + nameLine * NAME_LINES + rarityLine + DESIGN.name * unit,
    frameWidth,
    frameTop: top,
    photoWidth: frame.photoWidth,
    photoTop: top + frame.margin,
    textSide: (width - frameWidth) / 2 + 2 * unit,
    textGap: nameTop - top - frame.height,
    nameLine,
    nameSize: DESIGN.name * text,
    rarityLine,
    raritySize: DESIGN.rarity * text,
  };
}
