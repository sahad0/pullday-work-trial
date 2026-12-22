import type { Card } from '@/api/contract';

export const CARDS_PER_DAY = 8;

function seedFrom(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickDailyCards(day: string, cards: Card[]): Card[] {
  const rand = random(seedFrom(day));
  const picked: Card[] = [];
  const used = new Set<number>();
  while (picked.length < CARDS_PER_DAY && used.size < cards.length) {
    const i = Math.floor(rand() * cards.length);
    if (used.has(i)) continue;
    used.add(i);
    picked.push(cards[i]);
  }
  return picked;
}
