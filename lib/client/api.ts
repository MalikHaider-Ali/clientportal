// Browser-side helper for calling /api/v1. Client Components only.

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

type ApiOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Sent as JSON. */
  json?: unknown;
  /** Sent as multipart/form-data (file uploads). */
  formData?: FormData;
  signal?: AbortSignal;
};

// Matches cookieNames() in lib/auth/cookies.ts: prefixed over HTTPS, plain on localhost.
const CSRF_COOKIES = ["__Host-cp_csrf", "cp_csrf"];

function csrfToken(): string {
  for (const name of CSRF_COOKIES) {
    const match = document.cookie
      .split("; ")
      .find((entry) => entry.startsWith(`${name}=`));
    if (match) return decodeURIComponent(match.slice(name.length + 1));
  }
  return "";
}

function send(path: string, options: ApiOptions): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json" };
  const method = options.method ?? "GET";

  if (method !== "GET") headers["x-csrf-token"] = csrfToken();
  if (options.json !== undefined) headers["Content-Type"] = "application/json";

  return fetch(path, {
    method,
    headers,
    body: options.formData ?? (options.json !== undefined ? JSON.stringify(options.json) : undefined),
    credentials: "same-origin",
    signal: options.signal,
  });
}

// Concurrent 401s share one refresh call instead of each rotating the token.
let refreshing: Promise<boolean> | null = null;

function refreshSession(): Promise<boolean> {
  refreshing ??= send("/api/v1/auth/refresh", { method: "POST" })
    .then((response) => response.ok)
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

/**
 * Calls an /api/v1 endpoint and returns its JSON. Adds the CSRF header, and
 * when the access token has expired, renews the session once and retries.
 * Throws ApiRequestError with the server's message and per-field errors.
 */
export async function api<T = unknown>(path: string, options: ApiOptions = {}): Promise<T> {
  let response = await send(path, options);

  const isAuthRoute = path.startsWith("/api/v1/auth/");
  if (response.status === 401 && !isAuthRoute && (await refreshSession())) {
    response = await send(path, options);
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const error = payload?.error;
    throw new ApiRequestError(
      response.status,
      error?.code ?? "request_failed",
      error?.message ?? "Something went wrong. Please try again.",
      error?.fields ?? {},
    );
  }

  return payload as T;
}
