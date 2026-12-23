/** An error that maps to a specific HTTP response. Anything else becomes a 500. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly options: {
      fields?: Record<string, string[]>;
      headers?: Record<string, string>;
    } = {},
  ) {
    super(message);
    this.name = "ApiError";
  }

  static unauthenticated(): ApiError {
    return new ApiError(401, "unauthenticated", "Sign in to continue.");
  }

  static forbidden(): ApiError {
    return new ApiError(403, "forbidden", "You do not have access to this.");
  }

  /** Also used when a record exists but belongs to another client, so ids cannot be probed. */
  static notFound(what = "Resource"): ApiError {
    return new ApiError(404, "not_found", `${what} not found.`);
  }

  static rateLimited(retryAfterSeconds: number): ApiError {
    return new ApiError(
      429,
      "rate_limited",
      "Too many attempts. Please wait a few minutes and try again.",
      { headers: { "Retry-After": String(retryAfterSeconds) } },
    );
  }
}
