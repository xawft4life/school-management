/** Central typed fetch client for the SMS backend (`/api/v1`). */

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta: PageMeta | Record<string, unknown> | null;
  error?: { code: string; details: unknown } | null;
}

export interface PageMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
}

export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export interface Paged<T> {
  items: T;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

type Query = Record<string, string | number | boolean | undefined | null>;

export function buildQueryString(query?: Query): string {
  if (!query) return '';
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

let refreshing: Promise<void> | null = null;

async function tryRefresh(): Promise<boolean> {
  if (!refreshing) {
    refreshing = fetch('/api/v1/auth/refresh', {
      method: 'POST',
      credentials: 'include',
    })
      .then((res) => {
        if (!res.ok) throw new Error('refresh failed');
      })
      .finally(() => {
        refreshing = null;
      });
  }
  try {
    await refreshing;
    return true;
  } catch {
    return false;
  }
}

async function parseResponse<T>(res: Response): Promise<ApiEnvelope<T>> {
  let body: ApiEnvelope<T> | null = null;
  try {
    body = (await res.json()) as ApiEnvelope<T>;
  } catch {
    // fall through
  }
  if (!res.ok || !body || body.success !== true) {
    const message = body?.message ?? 'Something went wrong. Please try again.';
    const code = body?.error?.code;
    const details = body?.error?.details;
    if (body?.error?.details && typeof details === 'object' && details !== null && Array.isArray(details)) {
      throw new ApiClientError(res.status, message, code ?? 'ERROR', details);
    }
    throw new ApiClientError(res.status, message, code);
  }
  return body;
}

async function request<T>(
  method: string,
  path: string,
  options?: { body?: unknown; query?: Query; retry?: boolean },
): Promise<ApiEnvelope<T>> {
  const { body, query, retry = true } = options ?? {};

  const res = await fetch(`/api/v1${path}${buildQueryString(query)}`, {
    method,
    credentials: 'include',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && retry) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      return request<T>(method, path, { ...options, retry: false });
    }
  }

  return parseResponse<T>(res);
}

export const api = {
  async get<T>(path: string, query?: Query): Promise<ApiEnvelope<T>> {
    return request<T>('GET', path, { query });
  },
  async post<T>(path: string, body?: unknown, query?: Query): Promise<ApiEnvelope<T>> {
    return request<T>('POST', path, { body, query });
  },
  async patch<T>(path: string, body?: unknown, query?: Query): Promise<ApiEnvelope<T>> {
    return request<T>('PATCH', path, { body, query });
  },
  async put<T>(path: string, body?: unknown, query?: Query): Promise<ApiEnvelope<T>> {
    return request<T>('PUT', path, { body, query });
  },
  async delete<T>(path: string, query?: Query): Promise<ApiEnvelope<T>> {
    return request<T>('DELETE', path, { query });
  },
  async postMultipart<T>(path: string, form: FormData): Promise<ApiEnvelope<T>> {
    const res = await fetch(`/api/v1${path}`, {
      method: 'POST',
      credentials: 'include',
      body: form,
    });
    if (res.status === 401) {
      const refreshed = await tryRefresh();
      if (!refreshed) throw new ApiClientError(401, 'Session expired. Please sign in again.');
      return this.postMultipart<T>(path, form);
    }
    return parseResponse<T>(res);
  },
};

/** Normalize various paginated service return shapes into Paged<T>. */
export function toPaged<T>(envelope: ApiEnvelope<T[] | { items: T[] } | { items: T[]; total: number }>): Paged<T[]> {
  const data = envelope.data;
  const meta = (envelope.meta ?? {}) as PageMeta;
  const items = Array.isArray(data) ? data : (data?.items ?? []);
  const total = Array.isArray(data) ? (meta.total ?? items.length) : ((data as { total?: number }).total ?? meta.total ?? items.length);
  return {
    items: items as T[],
    total,
    page: meta.page ?? 1,
    limit: meta.limit ?? items.length,
    totalPages: meta.totalPages ?? 1,
  };
}
