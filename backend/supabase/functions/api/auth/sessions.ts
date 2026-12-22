import { createHash, randomBytes } from 'node:crypto';
import { createMiddleware } from 'hono/factory';
import type { Sql } from '../shared/db.ts';
import { apiError } from '../shared/errors.ts';
import { SESSION_DAYS } from '../shared/settings.ts';

export type AuthEnv = { Variables: { userId: string; tokenHash: string } };

export async function createSession(sql: Sql, userId: string) {
  const token = randomBytes(32).toString('base64url');
  await sql`
    insert into sessions (token_hash, user_id, expires_at)
    values (${hashToken(token)}, ${userId}, now() + ${SESSION_DAYS} * interval '1 day')`;
  return { token, userId };
}

export function requireUser(sql: Sql) {
  return createMiddleware<AuthEnv>(async (c, next) => {
    const header = c.req.header('Authorization') ?? '';
    if (!header.startsWith('Bearer ')) throw apiError(401, 'unauthorized', 'Sign in again.');
    const tokenHash = hashToken(header.slice('Bearer '.length));

    const [session] = await sql<{ user_id: string }[]>`
      select user_id from sessions
      where token_hash = ${tokenHash}
        and revoked_at is null
        and expires_at > now()`;
    if (!session) throw apiError(401, 'unauthorized', 'Sign in again.');

    c.set('userId', session.user_id);
    c.set('tokenHash', tokenHash);
    await next();
  });
}

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}
