import { Buffer } from 'node:buffer';
import { Hono } from 'hono';
import { resetOldSeedAccount } from '../seeds/reset-account.ts';
import { readBody, readString, type Body } from '../shared/body.ts';
import type { Sql } from '../shared/db.ts';
import { apiError, invalidRequest } from '../shared/errors.ts';
import { checkTimezone, setTimezone } from '../shared/users.ts';
import { createSession, requireUser, type AuthEnv } from './sessions.ts';

const MIN_PASSWORD_LENGTH = 6;
// bcrypt ignores everything after 72 bytes.
const MAX_PASSWORD_BYTES = 72;
const MAX_EMAIL_LENGTH = 254;

export function authRoutes(sql: Sql) {
  const routes = new Hono<AuthEnv>();

  routes.post('/signup', async (c) => {
    const body = await readBody(c);
    const email = readEmail(body);
    const password = readString(body, 'password');
    const timezone = readString(body, 'timezone');
    if (password.length < MIN_PASSWORD_LENGTH) {
      throw invalidRequest(`password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
    }
    if (Buffer.byteLength(password) > MAX_PASSWORD_BYTES) {
      throw invalidRequest(`password can be at most ${MAX_PASSWORD_BYTES} bytes.`);
    }
    await checkTimezone(sql, timezone);

    const [user] = await sql<{ id: string }[]>`
      insert into users (email, password_hash, timezone)
      values (${email}, extensions.crypt(${password}, extensions.gen_salt('bf', 10)), ${timezone})
      on conflict (email) do nothing
      returning id`;
    if (!user) throw apiError(409, 'email_taken', 'This email already has an account.');

    return c.json(await createSession(sql, user.id));
  });

  routes.post('/login', async (c) => {
    const body = await readBody(c);
    const email = readEmail(body);
    const password = readString(body, 'password');

    const [user] = await sql<{ id: string; seed_kind: string | null }[]>`
      select id, seed_kind from users
      where email = ${email} and password_hash = extensions.crypt(${password}, password_hash)`;
    if (!user) throw apiError(401, 'invalid_credentials', 'Wrong email or password.');

    // Before the seed check, because a seed account is rebuilt around its local day.
    if (body.timezone !== undefined) {
      const timezone = readString(body, 'timezone');
      await checkTimezone(sql, timezone);
      await setTimezone(sql, user.id, timezone);
    }
    if (user.seed_kind) await resetOldSeedAccount(sql, user.id);

    return c.json(await createSession(sql, user.id));
  });

  routes.post('/logout', requireUser(sql), async (c) => {
    await sql`update sessions set revoked_at = now() where token_hash = ${c.get('tokenHash')}`;
    return c.json({ ok: true });
  });

  return routes;
}

function readEmail(body: Body) {
  const email = readString(body, 'email').trim().toLowerCase();
  if (email.length > MAX_EMAIL_LENGTH || !/^\S+@\S+$/.test(email)) {
    throw invalidRequest('email is not valid.');
  }
  return email;
}
