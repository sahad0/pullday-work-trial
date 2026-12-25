import type { Rarity } from '@/api/contract';

import type { ColorName } from './colors';

export type CardSkin = {
  face: ColorName; // the thick card
  edge: ColorName; // its dark side
  line: ColorName; // around the face. The same as the face when the face is strong enough
  text: ColorName; // on the face
  back: Rarity | null; // the drawn card, see CardBack
};

// The big button under a new card. The edge is also the colour while the button is pressed.
export type ButtonColors = { background: ColorName; edge: ColorName; text: ColorName };

type RarityFacts = CardSkin & {
  label: string;
  shine: ColorName; // a part of its drawn card that is a little different from the face
  mark: ColorName; // the large star on its drawn card
  back: Rarity;
  button: ButtonColors;
};

// The one place for the name and the colours of a rarity: the binder, the card page, the swipe and the
// reveal all read them here. TypeScript shows an error when a rarity is added to the API contract without them.
// The button of a common card is violet, like its star: its own near white cannot be seen on the page.
export const RARITIES: Record<Rarity, RarityFacts> = {
  common: {
    label: 'Common',
    face: 'cream',
    edge: 'creamEdge',
    line: 'creamEdge',
    text: 'textPrimary',
    back: 'common',
    shine: 'creamTint',
    mark: 'primary',
    button: { background: 'primary', edge: 'primaryEdge', text: 'textOnPrimary' },
  },
  rare: {
    label: 'Rare',
    face: 'orange',
    edge: 'orangeEdge',
    line: 'orange',
    text: 'textPrimary',
    back: 'rare',
    shine: 'orangeTint',
    mark: 'cream',
    button: { background: 'orange', edge: 'orangeEdge', text: 'textPrimary' },
  },
  holo: {
    label: 'Holo',
    face: 'accent',
    edge: 'accentEdge',
    line: 'accent',
    text: 'textPrimary',
    back: 'holo',
    shine: 'accentTint',
    mark: 'primary',
    button: { background: 'accent', edge: 'accentEdge', text: 'textPrimary' },
  },
};

// An empty place for a card, and every card the user does not have.
export const EMPTY_CARD: CardSkin = {
  face: 'border',
  edge: 'borderEdge',
  line: 'border',
  text: 'textPrimary',
  back: null,
};

// How strong the layer is over the photo of a card the user does not have.
export const MISSING_VEIL = 0.68;

// The binder and the page of a card both use this, so a card keeps its colour when it flies.
export function cardColors(rarity: Rarity, owned: boolean): CardSkin {
  return owned ? RARITIES[rarity] : EMPTY_CARD;
}
