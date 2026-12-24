import type { Rarity } from '@/api/contract';

// Pure rules: which way a card is going, and when letting go counts as a grade.
// Distances are in dp from the middle, speeds in dp per second.

export const COMMIT_DISTANCE = 100;
const FLICK_SPEED = 700;

const WAYS: Record<Rarity, { x: number; y: number }> = {
  common: { x: -1, y: 0 },
  rare: { x: 1, y: 0 },
  holo: { x: 0, y: -1 },
};

// How much of a movement goes the way of this rarity. Negative means it goes against it.
export function along(rarity: Rarity, x: number, y: number): number {
  'worklet';
  return x * WAYS[rarity].x + y * WAYS[rarity].y;
}

// The stronger axis wins. Down is not a grade.
function directionOf(x: number, y: number): Rarity | null {
  'worklet';
  if (Math.abs(x) > Math.abs(y)) return x > 0 ? 'rare' : 'common';
  return y < 0 ? 'holo' : null;
}

// 0 to 1. At 1, letting go sorts the card this way.
export function strengthOf(rarity: Rarity, x: number, y: number): number {
  'worklet';
  if (directionOf(x, y) !== rarity) return 0;
  return Math.min(1, along(rarity, x, y) / COMMIT_DISTANCE);
}

// The strength of the way the card is going, whichever that is.
export function strongest(x: number, y: number): number {
  'worklet';
  const way = directionOf(x, y);
  return way ? strengthOf(way, x, y) : 0;
}

export function gradeOnRelease(x: number, y: number, velocityX: number, velocityY: number): Rarity | null {
  'worklet';
  // Dragged far enough, unless the finger was flicking the card back.
  const side = directionOf(x, y);
  if (side && strengthOf(side, x, y) === 1 && along(side, velocityX, velocityY) > -FLICK_SPEED) return side;

  // A short flick counts too, but not one that only brings the card back to the middle.
  const flick = directionOf(velocityX, velocityY);
  if (flick && along(flick, velocityX, velocityY) > FLICK_SPEED && along(flick, x, y) > 0) return flick;

  return null;
}
