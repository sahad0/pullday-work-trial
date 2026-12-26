import type { Rarity } from '@/api/contract';

// A grade key, on the page of the drawing. `lift` is how far it goes up, `push` how far down under a finger.
export const KEY = {
  width: 117,
  height: 92,
  radius: 20,
  edge: 7,
  lift: 10,
  push: 5,
  pressMs: 80,
  fadeMs: 180,
  maxFontScale: 1.1,
};

// How visible a key is that has no part in it now.
export const PALE = 0.35;

// The smaller key that takes the most recent card back.
export const UNDO_KEY = { width: 96, height: 40, radius: 20, edge: 5, push: 4 };
export const UNDO_LABEL = 'Undo last card';

export type KeyLook = 'question' | 'win' | 'missed' | 'answer' | 'pale';

// What a key says about the last card: the right guess, the wrong guess, the true answer after a wrong guess, or
// a key that had no part in it.
export function lookOf(
  key: Rarity,
  result: { guess: Rarity; card: { rarity: Rarity } } | null,
): KeyLook {
  if (!result) return 'question';
  const isGuess = result.guess === key;
  if (result.card.rarity === key) return isGuess ? 'win' : 'answer';
  return isGuess ? 'missed' : 'pale';
}
