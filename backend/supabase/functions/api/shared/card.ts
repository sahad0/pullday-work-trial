import type { Db } from './db.ts';
import type { Rarity } from './settings.ts';

export type CardRow = {
  id: string;
  game: 'pokemon' | 'onepiece';
  set_name: string;
  card_name: string;
  card_number: string | null;
  year: number | null;
  variety: string | null;
  grader: string;
  cert_number: string;
  grade: string; // Postgres numeric
  rarity: Rarity;
  price_cents: number;
  population: number;
  image_url: string;
  thumb_url: string | null;
  large_url: string | null;
  placeholder: string | null;
  image_ok: boolean;
  story: string;
  price_history: { date: string; price_cents: number }[];
};

export type CatalogueRow = Omit<CardRow, 'story' | 'price_history'>;

// Only what one tile of the binder shows.
export type TileRow = Pick<CardRow, 'id' | 'card_name' | 'rarity' | 'thumb_url'> & {
  owned: boolean;
};

export function toTile(row: TileRow) {
  return {
    id: row.id,
    cardName: row.card_name,
    rarity: row.rarity,
    thumbUrl: row.thumb_url,
    owned: row.owned,
  };
}

export function toCatalogueCard(row: CatalogueRow) {
  return {
    id: row.id,
    game: row.game,
    setName: row.set_name,
    cardName: row.card_name,
    cardNumber: row.card_number,
    year: row.year,
    variety: row.variety,
    grader: row.grader,
    certNumber: row.cert_number,
    grade: Number(row.grade),
    rarity: row.rarity,
    priceCents: row.price_cents,
    population: row.population,
    imageUrl: row.image_url,
    thumbUrl: row.thumb_url,
    largeUrl: row.large_url,
    placeholder: row.placeholder,
    imageOk: row.image_ok,
  };
}

export function toCard(row: CardRow) {
  return {
    ...toCatalogueCard(row),
    story: row.story,
    priceHistory: row.price_history.map((point) => ({
      date: point.date,
      priceCents: point.price_cents,
    })),
  };
}

export async function findCard(sql: Db, id: string) {
  const [row] = await sql<CardRow[]>`
    select cards.*, thumb_url, large_url, placeholder, coalesce(image_ok, true) as image_ok
    from cards
    left join card_images on card_id = cards.id
    where id = ${id}`;
  return row ? toCard(row) : null;
}
