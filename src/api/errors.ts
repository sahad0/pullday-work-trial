import { isAxiosError } from 'axios';

export class ApiError extends Error {
  constructor(
    readonly code: string, // a server code from backend/API.md, or 'network', 'timeout', 'unknown'
    message: string,
    readonly status: number, // 0 when the server did not answer
  ) {
    super(message);
  }
}

export function toApiError(error: unknown): ApiError {
  if (!isAxiosError(error)) return new ApiError('unknown', String(error), 0);

  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return new ApiError('timeout', 'The server took too long to answer.', 0);
  }
  if (!error.response) return new ApiError('network', 'Could not reach the server.', 0);

  // The body may be a web page instead of our error shape, for example from a firewall.
  const { status, data } = error.response;
  return new ApiError(data?.error?.code ?? 'unknown', data?.error?.message ?? error.message, status);
}
