import { Hono } from 'hono';
import type { AuthEnv } from '../auth/sessions.ts';
import { readBody } from '../shared/body.ts';
import { findCard } from '../shared/card.ts';
import { addDays } from '../shared/days.ts';
import type { Sql } from '../shared/db.ts';
import { CARDS_PER_DAY, DIRECTIONS, RARITIES } from '../shared/settings.ts';
import { loadUser } from '../shared/users.ts';
import { completeDay, readCompleteRequest } from './complete.ts';
import { getDeck } from './deck.ts';

export function dailyRoutes(sql: Sql) {
  const routes = new Hono<AuthEnv>();

  routes.get('/daily', async (c) => {
    const userId = c.get('userId');
    const user = await loadUser(sql, userId);
    const tomorrow = addDays(user.today, 1);

    const cards = await getDeck(sql, userId, user.today);
    const nextCards = await getDeck(sql, userId, tomorrow);
    await sql`
      insert into daily_issues (user_id, day)
      values (${userId}, ${user.today}), (${userId}, ${tomorrow})
      on conflict do nothing`;

    const [completion] = await sql<{ reward_card_id: string | null }[]>`
      select reward_card_id from completions where user_id = ${userId} and day = ${user.today}`;
    const rewardCardId = completion?.reward_card_id;

    return c.json({
      day: user.today,
      cards,
      completed: completion !== undefined,
      reward: rewardCardId ? await findCard(sql, rewardCardId) : null,
      next: { day: tomorrow, cards: nextCards },
      config: { cardsPerDay: CARDS_PER_DAY, rarities: RARITIES, directions: DIRECTIONS },
      serverTime: user.effective_now.toISOString(),
    });
  });

  routes.post('/daily/complete', async (c) => {
    const request = readCompleteRequest(await readBody(c));
    return c.json(await completeDay(sql, c.get('userId'), request));
  });

  return routes;
}
