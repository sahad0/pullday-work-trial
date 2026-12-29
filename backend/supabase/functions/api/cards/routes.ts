import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { Hono } from 'hono';
import type { AuthEnv } from '../auth/sessions.ts';
import {
  findCard,
  toCard,
  toCatalogueCard,
  toTile,
  type CardRow,
  type CatalogueRow,
  type TileRow,
} from '../shared/card.ts';
import type { Sql } from '../shared/db.ts';
import { apiError, invalidRequest } from '../shared/errors.ts';
import { compareCard } from './compare.ts';

const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 100;
const MAX_SEARCH_LENGTH = 100;

const SORTS = ['name', 'price', 'grade', 'year', 'title', 'rarity', 'acquired'] as const;
const ORDERS = ['asc', 'desc'] as const;
const FILTERS = ['all', 'owned', 'missing'] as const;
const VIEWS = ['full', 'tile'] as const;

export function cardRoutes(sql: Sql) {
  const routes = new Hono<AuthEnv>();

  const sortColumns = {
    name: sql`card_name`,
    price: sql`price_cents`,
    grade: sql`grade`,
    year: sql`coalesce(year, 0)`,
    // The name without how the card is printed, so "FA/BLACKSMITH" is under B.
    title: sql`regexp_replace(card_name, '^(FA|2Y)/', '')`,
    rarity: sql`array_position(array['common', 'rare', 'holo'], rarity)`,
    // A card the user does not own counts as older than every owned card.
    acquired: sql`coalesce(acquired_day, '0001-01-01'::date)`,
  };

  const filters = {
    all: sql`true`,
    owned: sql`acquired_day is not null`,
    missing: sql`acquired_day is null`,
  };

  routes.get('/cards', async (c) => {
    const userId = c.get('userId');
    const { q = '', cursor } = c.req.query();
    const sort = readChoice('sort', SORTS, c.req.query('sort'));
    const order = readChoice('order', ORDERS, c.req.query('order'));
    const filter = readChoice('filter', FILTERS, c.req.query('filter'));
    const view = readChoice('view', VIEWS, c.req.query('view'));
    const limit = readLimit(c.req.query('limit'));
    if (q.length > MAX_SEARCH_LENGTH) {
      throw invalidRequest(`q can be at most ${MAX_SEARCH_LENGTH} characters.`);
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

    const matching = sql`
      from cards
      left join card_images on card_images.card_id = cards.id
      left join user_cards on user_cards.card_id = cards.id and user_id = ${userId}
      where (card_name ilike ${pattern} or set_name ilike ${pattern})
        and ${filters[filter]}`;
    const columns =
      view === 'tile'
        ? sql`cards.id, card_name, rarity, thumb_url, acquired_day is not null as owned`
        : sql`cards.*, thumb_url, large_url, placeholder, coalesce(image_ok, true) as image_ok`;

    // One extra row tells us whether there is a next page.
    const rows = await sql<(CardRow & TileRow & { sort_value: string })[]>`
      select ${columns}, (${column})::text as sort_value
      ${matching} and ${afterCursor}
      order by ${column} ${direction}, id ${direction}
      limit ${limit + 1}`;
    const page = rows.slice(0, limit);

    let nextCursor = null;
    if (rows.length > limit) {
      const last = page[page.length - 1];
      nextCursor = encodeCursor(last.sort_value, last.id);
    }
    if (view === 'full') return c.json({ items: page.map(toCard), nextCursor });

    const [counts] = await sql<{ matching: number; owned: number; total: number }[]>`
      select
        (select count(*)::int ${matching}) as matching,
        (select count(*)::int from user_cards where user_id = ${userId}) as owned,
        (select count(*)::int from cards) as total`;
    return c.json({ items: page.map(toTile), nextCursor, counts });
  });

  routes.get('/cards/:id', async (c) => {
    const card = await findCard(sql, c.req.param('id'));
    if (!card) throw apiError(404, 'card_not_found', 'No such card.');
    // The comparison is extra. If it fails, the card is still sent, and the app leaves those parts out.
    const extra = await compareCard(sql, card.id).catch(() => ({}));
    return c.json({ ...card, ...extra });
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

// The first choice is the default.
function readChoice<T extends string>(
  name: string,
  choices: readonly T[],
  value: string = choices[0],
): T {
  const choice = choices.find((known) => known === value);
  if (!choice) throw invalidRequest(`${name} must be one of: ${choices.join(', ')}.`);
  return choice;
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
