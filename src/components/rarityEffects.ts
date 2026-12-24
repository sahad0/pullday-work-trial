import type { Rarity } from '@/api/contract';
import type { HapticStep } from '@/utils/playHaptics';

export type SpecialLayer = 'foil';

type RarityEffect = {
  haptics: HapticStep[]; // when its front is first seen, in the reveal
  special?: SpecialLayer; // an extra layer on the card, drawn in CardEffects. Its button in the reveal also gets a shine
};

// What makes a card feel common or special. How each rarity turns over is in src/features/reveal/moments.
// The colours are in src/theme/rarity.ts. TypeScript shows an error here when a rarity is added without an effect.
export const RARITY_EFFECTS: Record<Rarity, RarityEffect> = {
  common: {
    haptics: ['light'],
  },
  rare: {
    haptics: ['medium'],
  },
  holo: {
    haptics: ['light', 'heavy'],
    special: 'foil',
  },
};
