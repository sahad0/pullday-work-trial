import type { Context } from 'hono';
import { invalidRequest } from './errors.ts';

export type Body = Record<string, unknown>;

export async function readBody(c: Context): Promise<Body> {
  const body = await c.req.json().catch(() => null);
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw invalidRequest('The body must be a JSON object.');
  }
  return body as Body;
}

export function readString(body: Body, field: string): string {
  const value = body[field];
  if (typeof value !== 'string' || value === '') {
    throw invalidRequest(`${field} must be a non-empty string.`);
  }
  return value;
}
