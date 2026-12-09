/**
 * Typed HTTP client with Express CSRF token handshake and single-retry on 403.
 */

export class ApiError extends Error {
  readonly status: number;
  readonly body: string;

  constructor(status: number, body: string, message?: string) {
    super(message ?? `HTTP request failed with status ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

let cachedCsrfToken: string | null = null;
let inflightCsrfPromise: Promise<string> | null = null;

/**
 * Resets cached CSRF state between isolated unit tests.
 */
export function resetCsrfTokenForTests(): void {
  cachedCsrfToken = null;
  inflightCsrfPromise = null;
}

/**
 * Fetches and caches the Express CSRF token from `GET /csrf-token`.
 */
export async function ensureCsrfToken(forceRefresh = false): Promise<string> {
  if (!forceRefresh && cachedCsrfToken !== null) {
    return cachedCsrfToken;
  }

  if (forceRefresh) {
    cachedCsrfToken = null;
    inflightCsrfPromise = null;
  }

  if (inflightCsrfPromise) {
    return inflightCsrfPromise;
  }

  inflightCsrfPromise = (async () => {
    const response = await fetch('/csrf-token', {
      method: 'GET',
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new ApiError(
        response.status,
        body,
        `Failed to fetch CSRF token (${response.status})`,
      );
    }

    const payload = (await response.json()) as { token?: string };
    const token = typeof payload.token === 'string' ? payload.token : '';
    cachedCsrfToken = token;
    return token;
  })();

  try {
    return await inflightCsrfPromise;
  } finally {
    inflightCsrfPromise = null;
  }
}

/**
 * Performs an authenticated JSON request with automatic CSRF injection and
 * a single automatic token refresh retry when receiving HTTP 403.
 */
export async function apiFetch<T>(
  url: string,
  init?: RequestInit & { skipJson?: boolean },
): Promise<T> {
  const { skipJson = false, headers: initHeaders, ...restInit } = init ?? {};

  const buildHeaders = (csrfToken: string): Headers => {
    const headers = new Headers(initHeaders);
    if (csrfToken) {
      headers.set('X-CSRF-Token', csrfToken);
    }
    const isFormData =
      typeof FormData !== 'undefined' && restInit.body instanceof FormData;
    if (!isFormData && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    return headers;
  };

  let token = await ensureCsrfToken();
  let response = await fetch(url, {
    credentials: 'same-origin',
    ...restInit,
    headers: buildHeaders(token),
  });

  // Express csrf-sync returns 403 when session/token rotates; refresh once.
  if (response.status === 403) {
    token = await ensureCsrfToken(true);
    response = await fetch(url, {
      credentials: 'same-origin',
      ...restInit,
      headers: buildHeaders(token),
    });
  }

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new ApiError(
      response.status,
      body,
      `HTTP ${response.status}: ${response.statusText || 'Request failed'}`,
    );
  }

  if (skipJson || response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  if (!text) {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}
