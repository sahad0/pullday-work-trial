import { Hono } from 'hono';
import type { AuthEnv } from '../auth/sessions.ts';
import type { Sql } from '../shared/db.ts';

export function collectionRoutes(sql: Sql) {
  const routes = new Hono<AuthEnv>();

  routes.get('/collection', async (c) => {
    const rows = await sql<{ card_id: string; acquired_day: string }[]>`
      select card_id, acquired_day from user_cards
      where user_id = ${c.get('userId')}
      order by acquired_day desc, card_id`;
    return c.json({
      cardIds: rows.map((row) => row.card_id),
      items: rows.map((row) => ({ cardId: row.card_id, acquiredDay: row.acquired_day })),
    });
  });

  return routes;
}
