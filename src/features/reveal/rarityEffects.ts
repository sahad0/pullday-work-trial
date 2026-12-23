import type { Rarity } from '@/api/contract';
import type { CardBackVariant } from '@/components/CardBack';
import { RARITIES, type ColorName } from '@/theme';

import type { HapticStep } from './playHaptics';

export type SpecialLayer = 'foil';

type RarityEffect = {
  label: string;
  color: ColorName; // the pill
  accent: ColorName; // the sparkles and the outline
  back: CardBackVariant; // the user already sees it while the card waits
  settleDamping: number; // how the card lands: 1 is without a swing, lower swings more
  sparkles: number[]; // how many pop around the card, wave after wave
  sheen: number[]; // the duration of each band of light over the card, in ms
  outline: boolean; // the edge of the card lights up once
  showsOff: boolean; // the card leans left and right once by itself
  haptics: HapticStep[];
  special?: SpecialLayer; // an extra layer on the card, drawn in CardEffects
};

// What makes the reveal of a card feel common or special. Nothing else in the reveal knows a rarity by
// name. TypeScript shows an error here when a rarity is added without an effect.
export const RARITY_EFFECTS: Record<Rarity, RarityEffect> = {
  common: {
    ...RARITIES.common,
    accent: 'violet',
    back: 'logo',
    settleDamping: 0.8,
    sparkles: [2],
    sheen: [550],
    outline: false,
    showsOff: false,
    haptics: ['light'],
  },
  rare: {
    ...RARITIES.rare,
    accent: 'primary',
    back: 'sparkle',
    settleDamping: 0.48,
    sparkles: [4],
    sheen: [850],
    outline: true,
    showsOff: false,
    haptics: ['medium'],
  },
  holo: {
    ...RARITIES.holo,
    accent: 'accent',
    back: 'gold',
    settleDamping: 0.38,
    sparkles: [4, 4],
    sheen: [550, 900],
    outline: true,
    showsOff: true,
    haptics: ['light', 'heavy'],
    special: 'foil',
  },
};
