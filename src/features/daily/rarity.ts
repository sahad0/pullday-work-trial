import type { Rarity } from '@/api/contract';
import type { IconName } from '@/components/Icon';

export type Grade = { rarity: Rarity; arrow: IconName };

// The three ways to sort a card, in the order of the buttons. Their colours are in src/theme/rarity.ts.
export const GRADES: Grade[] = [
  { rarity: 'common', arrow: 'arrowLeft' },
  { rarity: 'holo', arrow: 'arrowUp' },
  { rarity: 'rare', arrow: 'arrowRight' },
];
