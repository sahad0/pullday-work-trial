// Creates the tables, loads the cards and creates the test accounts. Safe to run again.
import { readFile } from 'node:fs/promises';
import postgres from 'postgres';

const SEED_KINDS = ['new', 'today', 'done', 'missed', 'collector'];
const SEED_PASSWORD = 'pullday123';

const url = process.env.DATABASE_URL || process.env.DATABASE_URL_SESSION;
if (!url) throw new Error('Set DATABASE_URL or DATABASE_URL_SESSION');

const cardsSchema = await readFile(new URL('../../data/schema.sql', import.meta.url), 'utf8');
const schema = await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8');
const cards = await readFile(new URL('../../data/data.sql', import.meta.url), 'utf8');

const sql = postgres(url, { max: 1, onnotice: () => {} });

try {
  // data/schema.sql cannot run twice, so it only runs when there is no cards table.
  const [{ exists }] = await sql`select to_regclass('public.cards') is not null as exists`;
  if (!exists) await sql.unsafe(cardsSchema).simple();
  await sql.unsafe(schema).simple();
  console.log('tables ready');

  const existingCards = await sql`select 1 from cards limit 1`;
  if (existingCards.length === 0) await sql.unsafe(cards).simple();
  const [{ count }] = await sql`select count(*)::int as count from cards`;
  console.log(`${count} cards ready`);

  // Only the logins. The API builds an account's history when it signs in and created_at is before today,
  // so the old date here makes the next sign-in build it.
  for (const kind of SEED_KINDS) {
    await sql`
      insert into users (email, password_hash, timezone, seed_kind, created_at)
      values (
        ${`${kind}@pullday.test`},
        extensions.crypt(${SEED_PASSWORD}, extensions.gen_salt('bf', 10)),
        'Asia/Kolkata',
        ${kind},
        'epoch'
      )
      on conflict (email) do update set created_at = excluded.created_at`;
  }
  console.log(`${SEED_KINDS.length} test accounts ready`);
} finally {
  await sql.end();
}
