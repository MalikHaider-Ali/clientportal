import "server-only";
import { isHttps } from "@/lib/env";
import { ACCESS_TOKEN_TTL_SECONDS } from "@/lib/auth/jwt";

export const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

/**
 * Cookie names. Over HTTPS they carry the `__Host-` prefix, which makes the
 * browser refuse them unless they are Secure, host-only and scoped to "/", so
 * a sibling subdomain cannot plant or overwrite them. Plain names are used on
 * http://localhost, where Secure cookies are not reliably stored.
 *
 * lib/client/api.ts reads the CSRF cookie by these same two names.
 */
export function cookieNames() {
  const prefix = isHttps() ? "__Host-" : "";
  return {
    access: `${prefix}cp_access`,
    refresh: `${prefix}cp_refresh`,
    csrf: `${prefix}cp_csrf`,
  };
}

type CookieOptions = {
  httpOnly: boolean;
  secure: boolean;
  sameSite: "lax";
  path: "/";
  maxAge: number;
};

function options(httpOnly: boolean, maxAge: number): CookieOptions {
  return { httpOnly, secure: isHttps(), sameSite: "lax", path: "/", maxAge };
}

/** Anything with a cookie `set` method: `await cookies()` or `response.cookies`. */
export type CookieWriter = {
  set(name: string, value: string, options: CookieOptions): unknown;
};

export function writeSessionCookies(
  target: CookieWriter,
  tokens: { accessToken: string; refreshToken: string },
): void {
  const names = cookieNames();
  target.set(names.access, tokens.accessToken, options(true, ACCESS_TOKEN_TTL_SECONDS));
  target.set(names.refresh, tokens.refreshToken, options(true, REFRESH_TOKEN_TTL_SECONDS));
}

export function clearSessionCookies(target: CookieWriter): void {
  const names = cookieNames();
  target.set(names.access, "", options(true, 0));
  target.set(names.refresh, "", options(true, 0));
}

/** The CSRF cookie is deliberately readable by scripts: the client echoes it in a header. */
export function writeCsrfCookie(target: CookieWriter, token: string): void {
  target.set(cookieNames().csrf, token, options(false, REFRESH_TOKEN_TTL_SECONDS));
}
