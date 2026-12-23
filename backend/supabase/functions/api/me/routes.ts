import { Hono } from 'hono';
import type { AuthEnv } from '../auth/sessions.ts';
import { readBody, readString } from '../shared/body.ts';
import type { Sql } from '../shared/db.ts';
import { checkTimezone, setTimezone } from '../shared/users.ts';
import { getMe } from './get-me.ts';

export function meRoutes(sql: Sql) {
  const routes = new Hono<AuthEnv>();

  routes.get('/me', async (c) => {
    return c.json(await getMe(sql, c.get('userId')));
  });

  routes.put('/me/timezone', async (c) => {
    const userId = c.get('userId');
    const timezone = readString(await readBody(c), 'timezone');
    await checkTimezone(sql, timezone);
    await setTimezone(sql, userId, timezone);
    return c.json(await getMe(sql, userId));
  });

  // The user finished or skipped the introduction. There is no way back, except the debug reset.
  routes.post('/me/onboarded', async (c) => {
    const userId = c.get('userId');
    await sql`update users set onboarded = true where id = ${userId}`;
    return c.json(await getMe(sql, userId));
  });

  return routes;
}
