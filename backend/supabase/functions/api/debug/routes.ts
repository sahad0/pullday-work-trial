import { Hono } from 'hono';
import type { AuthEnv } from '../auth/sessions.ts';
import { recomputeLaterStreaks } from '../daily/streak.ts';
import { getMe } from '../me/get-me.ts';
import { resetAccount } from '../seeds/reset-account.ts';
import { readBody } from '../shared/body.ts';
import type { Sql } from '../shared/db.ts';
import { invalidRequest } from '../shared/errors.ts';
import { loadUser } from '../shared/users.ts';

export function debugRoutes(sql: Sql) {
  const routes = new Hono<AuthEnv>();

  routes.post('/time', async (c) => {
    const { deltaDays } = await readBody(c);
    if (deltaDays !== 1 && deltaDays !== -1) throw invalidRequest('deltaDays must be 1 or -1.');
    // The stored day is cleared, or moving back would have no effect.
    await sql`
      update users
      set debug_offset_days = debug_offset_days + ${deltaDays}, day_high_water = null
      where id = ${c.get('userId')}`;
    return c.json(await getMe(sql, c.get('userId')));
  });

  routes.post('/reset-today', async (c) => {
    const userId = c.get('userId');
    await sql.begin(async (tx) => {
      const { today } = await loadUser(tx, userId);
      const [completion] = await tx<{ reward_card_id: string | null }[]>`
        delete from completions where user_id = ${userId} and day = ${today}
        returning reward_card_id`;
      if (completion?.reward_card_id) {
        await tx`
          delete from user_cards
          where user_id = ${userId} and card_id = ${completion.reward_card_id}`;
      }
      await recomputeLaterStreaks(tx, userId, today, 0);
    });
    return c.json(await getMe(sql, userId));
  });

  routes.post('/reset-account', async (c) => {
    await resetAccount(sql, c.get('userId'));
    return c.json(await getMe(sql, c.get('userId')));
  });

  return routes;
}
