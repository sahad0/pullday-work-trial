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

type CardColors = {
  page: ColorName; // behind the card: its tile in the binder and its own page
  face: ColorName; // the giant shape on its page
  edge: ColorName; // the darker copy just below that shape, which gives it depth
  badge: ColorName; // behind the name of the rarity
  badgeText: ColorName;
};

const OWNED_COLORS: Record<Rarity, CardColors> = {
  common: {
    page: 'mint',
    face: 'textOnPrimary',
    edge: 'mintEdge',
    badge: 'mintEdge',
    badgeText: 'textPrimary',
  },
  rare: {
    page: 'accentSoft',
    face: 'accent',
    edge: 'accentEdge',
    badge: 'accent',
    badgeText: 'textPrimary',
  },
  // Purple is the colour of the best cards.
  holo: {
    page: 'lavender',
    face: 'primary',
    edge: 'primaryEdge',
    badge: 'primary',
    badgeText: 'accent',
  },
};

const MISSING_COLORS: CardColors = {
  page: 'missingPage',
  face: 'missingPoster',
  edge: 'missingVeil',
  badge: 'missingVeil',
  badgeText: 'textPrimary',
};

// The binder and the page of a card both use this, so a card flies to a page of its own colour.
// A card the user does not have is always grey.
export function cardColors(rarity: Rarity, owned: boolean): CardColors {
  return owned ? OWNED_COLORS[rarity] : MISSING_COLORS;
}
