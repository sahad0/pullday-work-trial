import { Hono } from 'hono';
import { authRoutes } from './auth/routes.ts';
import { requireUser } from './auth/sessions.ts';
import { cardRoutes } from './cards/routes.ts';
import { collectionRoutes } from './collection/routes.ts';
import { dailyRoutes } from './daily/routes.ts';
import { debugRoutes } from './debug/routes.ts';
import { meRoutes } from './me/routes.ts';
import type { Sql } from './shared/db.ts';
import { handleError } from './shared/errors.ts';
import { DEBUG_TOOLS } from './shared/settings.ts';

// basePath is '/api' on Supabase, which keeps the function name in the path, and '/' on Node.
export function createApp(sql: Sql, basePath: string) {
  const app = new Hono().basePath(basePath);

  app.onError(handleError);
  app.notFound((c) => c.json({ error: { code: 'not_found', message: 'No such route.' } }, 404));

  app.get('/health', async (c) => {
    await sql`select 1`;
    return c.json({ ok: true });
  });
  app.route('/auth', authRoutes(sql));

  app.use('/debug/*', async (c, next) => {
    if (!DEBUG_TOOLS) return c.notFound();
    await next();
  });

  // Every route below needs a signed-in user.
  app.use(requireUser(sql));
  app.route('/', meRoutes(sql));
  app.route('/', cardRoutes(sql));
  app.route('/', collectionRoutes(sql));
  app.route('/', dailyRoutes(sql));
  app.route('/debug', debugRoutes(sql));

  return app;
}
