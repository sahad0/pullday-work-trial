// How many copies of a card there are, in small cards and in words. Only counts. Tested in cardPage.test.mjs.
import type { ServerCardPage } from '@/api/types';

const MOST_CARDS = 10;
const GROUPS = [1, 10, 100, 1000];

// Above 10 copies one small card stands for 10, 100 or 1,000 of them. The most copies in Pullday are 13,279:
// that is 13 cards, and a pale one for the rest.
export function copyCards(copies: number) {
  const each = GROUPS.find((group) => copies <= group * MOST_CARDS) ?? GROUPS[GROUPS.length - 1];
  return { each, whole: Math.floor(copies / each), hasRest: copies % each > 0 };
}

type Compared = NonNullable<ServerCardPage['compared']>;

// "Rarer than 91% of all cards". Never 100: a card is not rarer than itself. Undefined: there is nothing to say.
export function rarerPercent({ cards, moreCopies }: Compared) {
  const percent = Math.min(99, Math.round((moreCopies / cards) * 100));
  return percent > 0 ? percent : undefined;
}

// "1 in 10" for a rarity that few cards have, and "7 in 10" for one that most have.
export function rarityShare({ cards, sameRarity }: Compared) {
  if (sameRarity * 2 > cards) return `${Math.round((sameRarity / cards) * 10)} in 10`;
  return `1 in ${Math.round(cards / sameRarity)}`;
}
