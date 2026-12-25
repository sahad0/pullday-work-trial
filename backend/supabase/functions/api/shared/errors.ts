import type { Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import postgres from 'postgres';

export function apiError(status: ContentfulStatusCode, code: string, message: string) {
  const res = Response.json({ error: { code, message } }, { status });
  return new HTTPException(status, { res });
}

export function invalidRequest(message: string) {
  return apiError(400, 'invalid_request', message);
}

export function handleError(err: Error, c: Context) {
  if (err instanceof HTTPException) return err.getResponse();

  // Only the stack: the full Postgres error can hold values from the request.
  console.error(err.stack);

  // Postgres class 22: a value it cannot read, such as a zero byte in a search text.
  if (err instanceof postgres.PostgresError && err.code.startsWith('22')) {
    return c.json(
      { error: { code: 'invalid_request', message: 'A value could not be read.' } },
      400,
    );
  }
  return c.json({ error: { code: 'internal', message: 'Something went wrong.' } }, 500);
}
