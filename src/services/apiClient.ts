// HTTP client foundation prepared for the future FastAPI backend.
// No live requests are made during the frontend prototype phase.

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1';

export const BACKEND_INTEGRATION_ENABLED = false;

export class BackendNotReadyError extends Error {
  public readonly endpoint: string;

  constructor(endpoint: string) {
    super(
      `Backend endpoint ${endpoint} is not connected yet. RepoSathi is running in local DEMO prototype mode.`
    );
    this.name = 'BackendNotReadyError';
    this.endpoint = endpoint;
  }
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  if (!BACKEND_INTEGRATION_ENABLED) {
    throw new BackendNotReadyError(`${options.method ?? 'GET'} ${path}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    signal: options.signal,
  });

  if (!response.ok) {
    throw new Error(`API ${response.status}: ${response.statusText}`);
  }

  return (await response.json()) as T;
}
