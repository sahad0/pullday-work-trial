import type { Db } from '../shared/db.ts';
import type { Rarity } from '../shared/settings.ts';

type SetCardRow = {
  id: string;
  card_name: string;
  rarity: Rarity;
  thumb_url: string | null;
  price_cents: number;
  population: number;
};

type Counts = { cards: number; sameRarity: number; moreCopies: number };

// How one card stands among all cards, and the other cards of its set. Only for the page of a card.
export async function compareCard(sql: Db, id: string) {
  const [counts] = await sql<Counts[]>`
    select
      count(*)::int as cards,
      count(*) filter (where cards.rarity = this.rarity)::int as "sameRarity",
      count(*) filter (where cards.population > this.population)::int as "moreCopies"
    from cards, (select rarity, population from cards where id = ${id}) as this`;

  // Two games can have a set with the same name.
  const others = await sql<SetCardRow[]>`
    select cards.id, cards.card_name, cards.rarity, thumb_url, cards.price_cents, cards.population
    from cards
    join cards as this on this.game = cards.game and this.set_name = cards.set_name
    left join card_images on card_id = cards.id
    where this.id = ${id} and cards.id <> ${id}
    order by cards.population, cards.id`;

  return {
    compared: counts,
    setCards: others.map((row) => ({
      id: row.id,
      cardName: row.card_name,
      rarity: row.rarity,
      thumbUrl: row.thumb_url,
      priceCents: row.price_cents,
      population: row.population,
    })),
  };
}
