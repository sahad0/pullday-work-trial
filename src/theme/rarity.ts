import type { Rarity } from '@/api/contract';

import type { ColorName } from './colors';

type RarityFacts = {
  label: string;
  color: ColorName; // of its pill, with dark text
  rank: number; // 1 is the rarest
};

// The one place for the name and the colour of a rarity. TypeScript shows an error here when a rarity
// is added to the API contract without them.
export const RARITIES: Record<Rarity, RarityFacts> = {
  common: { label: 'Common', color: 'lavender', rank: 3 },
  rare: { label: 'Rare', color: 'violet', rank: 2 },
  holo: { label: 'Holo', color: 'accent', rank: 1 },
};
