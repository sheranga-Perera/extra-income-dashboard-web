const DEFAULT_API_BASE_URL = 'http://localhost:8081/ei-dashboard';
const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? DEFAULT_API_BASE_URL;
const BASE_URL = rawBaseUrl?.endsWith('/') ? rawBaseUrl.slice(0, -1) : rawBaseUrl;
const USE_CREDENTIALS = import.meta.env.VITE_API_USE_CREDENTIALS === 'true';

let authToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

function hasAuthorizationHeader(headers: HeadersInit | undefined): boolean {
  if (!headers) {
    return false;
  }
  if (headers instanceof Headers) {
    return headers.has('Authorization');
  }
  if (Array.isArray(headers)) {
    return headers.some(([key]) => key.toLowerCase() === 'authorization');
  }
  return Object.keys(headers).some((key) => key.toLowerCase() === 'authorization');
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers ?? {});
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (authToken && !hasAuthorizationHeader(options.headers) && !path.startsWith('/auth/')) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: options.credentials ?? (USE_CREDENTIALS ? 'include' : 'omit')
  });

  if (!response.ok) {
    const text = await response.text();
    let message = text;
    try {
      const data = text ? JSON.parse(text) : null;
      if (data?.message) {
        message = data.message;
      }
    } catch {
      // ignore JSON parse errors
    }
    if (response.status === 401 && !path.startsWith('/auth/')) {
      setAuthToken(null);
      unauthorizedHandler?.();
    }
    const statusLabel = `${response.status} ${response.statusText}`.trim();
    throw new Error(message || statusLabel || 'Request failed');
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** One page of a list endpoint (backend `PageResponse`). */
export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

/** `?a=1&page=0` from the given params, skipping empty values. */
export function query(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') search.set(key, String(value));
  });
  const text = search.toString();
  return text ? `?${text}` : '';
}
