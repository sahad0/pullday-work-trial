// Deno entry (Supabase Edge Function). The Node entry is backend/src/dev-server.ts.
import { createApp } from './app.ts';
import { createDb } from './shared/db.ts';

declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: (req: Request) => Response | Promise<Response>): void;
};

// SUPABASE_DB_URL is set by the platform. DB_URL is our own override, for the transaction pooler.
const url = Deno.env.get('DB_URL') ?? Deno.env.get('SUPABASE_DB_URL');
if (!url) throw new Error('SUPABASE_DB_URL is not set');

const app = createApp(createDb(url), '/api');

Deno.serve(async (req) => {
  const response = await app.fetch(req);
  // Supabase sometimes never sends the response if part of the request was left unread.
  if (!req.bodyUsed) await req.arrayBuffer();
  return response;
});
