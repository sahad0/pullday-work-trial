import type { Api } from './contract';

export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, message: string, body?: unknown) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

type Method = 'GET' | 'POST' | 'PUT';

export function createApi(baseUrl: string | undefined, getToken: () => string | null): Api {
  async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
    if (!baseUrl) {
      throw new ApiError(0, 'EXPO_PUBLIC_API_URL is not set');
    }
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(baseUrl + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      throw new ApiError(res.status, `${method} ${path} failed with ${res.status}`, json);
    }
    return json as T;
  }

  return {
    signup: (email, password, timezone) => request('POST', '/auth/signup', { email, password, timezone }),
    login: (email, password) => request('POST', '/auth/login', { email, password }),
    me: () => request('GET', '/me'),
    updateTimezone: (timezone) => request('PUT', '/me/timezone', { timezone }),
    cards: (params) => {
      const qs = (['q', 'sort', 'cursor', 'limit'] as const)
        .filter((k) => params[k] !== undefined)
        .map((k) => `${k}=${encodeURIComponent(String(params[k]))}`)
        .join('&');
      return request('GET', qs ? `/cards?${qs}` : '/cards');
    },
    card: (id) => request('GET', `/cards/${encodeURIComponent(id)}`),
    collection: () => request('GET', '/collection'),
    daily: () => request('GET', '/daily'),
    complete: (req) => request('POST', '/daily/complete', req),
  };
}

export const api = createApi(process.env.EXPO_PUBLIC_API_URL, () => null);
