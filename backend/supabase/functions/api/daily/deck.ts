import { toCard, type CardRow } from '../shared/card.ts';
import type { Db } from '../shared/db.ts';
import { CARDS_PER_DAY, DECK_SECRET } from '../shared/settings.ts';

// The same user and day always give the same cards, so nothing has to be stored.
export async function getDeck(sql: Db, userId: string, day: string) {
  const seed = `${userId}:${day}:${DECK_SECRET}:`;
  const rows = await sql<CardRow[]>`
    select cards.*, thumb_url, large_url, placeholder, coalesce(image_ok, true) as image_ok
    from cards
    left join card_images on card_id = cards.id
    order by md5(${seed} || id)
    limit ${CARDS_PER_DAY}`;
  return rows.map(toCard);
}

// Null when the user already owns every card with a working image.
export async function pickReward(sql: Db, userId: string, day: string) {
  const seed = `${userId}:${day}:${DECK_SECRET}:reward:`;
  const [row] = await sql<CardRow[]>`
    select cards.*, thumb_url, large_url, placeholder, coalesce(image_ok, true) as image_ok
    from cards
    left join card_images on card_id = cards.id
    where coalesce(image_ok, true)
      and not exists (
        select 1 from user_cards where user_id = ${userId} and card_id = cards.id
      )
    order by md5(${seed} || id)
    limit 1`;
  return row ? toCard(row) : null;
}
