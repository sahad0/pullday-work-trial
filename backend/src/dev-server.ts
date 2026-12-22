// Node entry for local runs. The hosted entry is supabase/functions/api/index.ts.
import { serve } from '@hono/node-server';
import { createApp } from '../supabase/functions/api/app.ts';
import { createDb } from '../supabase/functions/api/shared/db.ts';

const url = process.env.DATABASE_URL || process.env.DATABASE_URL_SESSION;
if (!url) throw new Error('Set DATABASE_URL or DATABASE_URL_SESSION');

const port = Number(process.env.PORT || 8787);
const app = createApp(createDb(url), '/');

serve({ fetch: app.fetch, port }, () => console.log(`API on http://localhost:${port}`));
