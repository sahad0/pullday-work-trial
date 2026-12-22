import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { Hono } from 'hono';
import { findCard, toCard, toCatalogueCard, type CardRow, type CatalogueRow } from '../shared/card.ts';
import type { Sql } from '../shared/db.ts';
import { apiError, invalidRequest } from '../shared/errors.ts';

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;
const MAX_SEARCH_LENGTH = 100;

export function cardRoutes(sql: Sql) {
  const routes = new Hono();

  const sortColumns = {
    name: sql`card_name`,
    price: sql`price_cents`,
    grade: sql`grade`,
    year: sql`coalesce(year, 0)`,
  };

  routes.get('/cards', async (c) => {
    const { q = '', sort = 'name', order = 'asc', cursor } = c.req.query();
    const limit = readLimit(c.req.query('limit'));
    if (q.length > MAX_SEARCH_LENGTH) {
      throw invalidRequest(`q can be at most ${MAX_SEARCH_LENGTH} characters.`);
    }
    if (sort !== 'name' && sort !== 'price' && sort !== 'grade' && sort !== 'year') {
      throw invalidRequest('sort must be name, price, grade or year.');
    }
    if (order !== 'asc' && order !== 'desc') {
      throw invalidRequest('order must be asc or desc.');
    }

    const pattern = `%${escapeWildcards(q.trim())}%`;
    const column = sortColumns[sort];
    const direction = order === 'asc' ? sql`asc` : sql`desc`;

    let afterCursor = sql`true`;
    if (cursor) {
      const { sortValue, id } = decodeCursor(cursor);
      afterCursor =
        order === 'asc'
          ? sql`(${column}, id) > (${sortValue}, ${id})`
          : sql`(${column}, id) < (${sortValue}, ${id})`;
    }

    // One extra row tells us whether there is a next page.
    const rows = await sql<(CardRow & { sort_value: string })[]>`
      select cards.*, thumb_url, large_url, placeholder, coalesce(image_ok, true) as image_ok,
        (${column})::text as sort_value
      from cards
      left join card_images on card_id = cards.id
      where (card_name ilike ${pattern} or set_name ilike ${pattern})
        and ${afterCursor}
      order by ${column} ${direction}, id ${direction}
      limit ${limit + 1}`;
    const page = rows.slice(0, limit);

    let nextCursor = null;
    if (rows.length > limit) {
      const last = page[page.length - 1];
      nextCursor = encodeCursor(last.sort_value, last.id);
    }
    return c.json({ items: page.map(toCard), nextCursor });
  });

  routes.get('/cards/:id', async (c) => {
    const card = await findCard(sql, c.req.param('id'));
    if (!card) throw apiError(404, 'card_not_found', 'No such card.');
    return c.json(card);
  });

  routes.get('/catalogue', async (c) => {
    const rows = await sql<CatalogueRow[]>`
      select id, game, set_name, card_name, card_number, year, variety, grader, cert_number, grade,
        rarity, price_cents, population, image_url, thumb_url, large_url, placeholder,
        coalesce(image_ok, true) as image_ok
      from cards
      left join card_images on card_id = cards.id
      order by id`;
    const items = rows.map(toCatalogueCard);
    // Changes when any card changes, so the app knows its saved copy is old.
    const version = createHash('sha256').update(JSON.stringify(items)).digest('hex');
    return c.json({ version, items });
  });

  return routes;
}

function readLimit(value: string | undefined) {
  if (value === undefined) return DEFAULT_LIMIT;
  const limit = Number(value);
  if (!Number.isInteger(limit) || limit < 1) {
    throw invalidRequest('limit must be a positive whole number.');
  }
  return Math.min(limit, MAX_LIMIT);
}

// % and _ are wildcards in ilike. A backslash makes them plain text.
function escapeWildcards(text: string) {
  return text.replace(/[\\%_]/g, '\\$&');
}

function encodeCursor(sortValue: string, id: string) {
  return Buffer.from(JSON.stringify({ sortValue, id })).toString('base64url');
}

function decodeCursor(cursor: string): { sortValue: string; id: string } {
  try {
    const { sortValue, id } = JSON.parse(Buffer.from(cursor, 'base64url').toString());
    if (typeof sortValue === 'string' && typeof id === 'string') return { sortValue, id };
  } catch {
    // Not valid JSON, so not one of our cursors.
  }
  throw invalidRequest('cursor is not valid.');
}
