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

  // Only the logins. The API builds each account's history when it signs in.
  // Only "new" still has to see the introduction. Running this again puts that back.
  for (const kind of SEED_KINDS) {
    await sql`
      insert into users (email, password_hash, timezone, seed_kind, onboarded)
      values (
        ${`${kind}@pullday.test`},
        extensions.crypt(${SEED_PASSWORD}, extensions.gen_salt('bf', 10)),
        'Asia/Kolkata',
        ${kind},
        ${kind !== 'new'}
      )
      on conflict (email) do update set onboarded = excluded.onboarded`;
  }
  console.log(`${SEED_KINDS.length} test accounts ready`);
} finally {
  await sql.end();
}
