import "server-only";
import type { NextRequest } from "next/server";
import { env } from "@/lib/env";
import { cookieNames } from "@/lib/auth/cookies";
import {
  deriveKey,
  hmacBase64Url,
  randomToken,
  safeEqual,
} from "@/lib/security/crypto";

// Imported by proxy.ts: no database access in this module.

export const CSRF_HEADER = "x-csrf-token";

function key(): Buffer {
  return deriveKey(env().JWT_SECRET, "csrf");
}

/** A signed double-submit token: `<nonce>.<HMAC(nonce)>`. */
export function issueCsrfToken(): string {
  const nonce = randomToken(18);
  return `${nonce}.${hmacBase64Url(key(), nonce)}`;
}

export function isValidCsrfToken(token: string | undefined): boolean {
  if (!token) return false;
  const [nonce, signature, ...rest] = token.split(".");
  if (!nonce || !signature || rest.length > 0) return false;
  return safeEqual(signature, hmacBase64Url(key(), nonce));
}

/**
 * CSRF check for state-changing requests. Two independent conditions must hold:
 *
 * 1. The request comes from our own origin. Browsers set `Origin` on every
 *    cross-origin and every non-GET request, and scripts cannot forge it.
 * 2. The `x-csrf-token` header matches the CSRF cookie and carries our
 *    signature. Another site can neither read the cookie nor set the header.
 *
 * Session cookies are also SameSite=Lax, so this is defence in depth.
 */
export function checkCsrf(request: NextRequest): { ok: true } | { ok: false; reason: string } {
  const origin = request.headers.get("origin");

  if (origin) {
    if (!isOwnOrigin(origin, request)) {
      return { ok: false, reason: "cross-origin request" };
    }
  } else if (request.headers.get("sec-fetch-site") !== "same-origin") {
    return { ok: false, reason: "missing origin" };
  }

  const header = request.headers.get(CSRF_HEADER) ?? undefined;
  const cookie = request.cookies.get(cookieNames().csrf)?.value;

  if (!header || !cookie || !safeEqual(header, cookie)) {
    return { ok: false, reason: "csrf token mismatch" };
  }
  if (!isValidCsrfToken(header)) {
    return { ok: false, reason: "csrf token signature invalid" };
  }

  return { ok: true };
}

function isOwnOrigin(origin: string, request: NextRequest): boolean {
  if (origin === new URL(env().APP_URL).origin) return true;

  // Also accept the host the browser actually addressed, so the app works when
  // reached by a hostname other than APP_URL (LAN IP during development,
  // preview deployments). `Host` is set by the browser, not by page scripts.
  try {
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    return host !== null && new URL(origin).host === host;
  } catch {
    return false;
  }
}
