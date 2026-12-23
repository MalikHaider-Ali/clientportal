import { NextResponse, type NextRequest } from "next/server";
import { ApiError } from "@/lib/api/errors";
import { getClientIp, route } from "@/lib/api/route";
import {
  clearSessionCookies,
  cookieNames,
  writeSessionCookies,
} from "@/lib/auth/cookies";
import { destinationFor, LOGIN, areaFor, safeNextPath } from "@/lib/auth/redirects";
import { rotateSession } from "@/lib/auth/session";
import { env } from "@/lib/env";

/**
 * POST /api/v1/auth/refresh — rotate the refresh token, get a new access token.
 *
 * Called by lib/client/api.ts when an API request comes back 401.
 */
export const POST = route({ auth: "public" }, async ({ request, ip, userAgent }) => {
  const refreshToken = request.cookies.get(cookieNames().refresh)?.value;
  const result = refreshToken ? await rotateSession(refreshToken, { ip, userAgent }) : null;

  if (!result?.ok) {
    const error = ApiError.unauthenticated();
    const response = NextResponse.json(
      { error: { code: error.code, message: error.message } },
      { status: 401 },
    );
    clearSessionCookies(response.cookies);
    return response;
  }

  const response = NextResponse.json({ ok: true });
  writeSessionCookies(response.cookies, result.tokens);
  return response;
});

/**
 * GET /api/v1/auth/refresh?next=/portal/... — the same rotation for page
 * navigations. proxy.ts sends the browser here when a signed-in page is
 * requested with an expired access token; we rotate and send it back.
 *
 * A GET that changes state is acceptable here because the only effect is
 * renewing the caller's own session, and `next` is restricted to same-site
 * page paths.
 */
export async function GET(request: NextRequest): Promise<Response> {
  const origin = new URL(env().APP_URL).origin;
  const next = request.nextUrl.searchParams.get("next");

  const refreshToken = request.cookies.get(cookieNames().refresh)?.value;
  const result = refreshToken
    ? await rotateSession(refreshToken, {
        ip: getClientIp(request),
        userAgent: request.headers.get("user-agent"),
      })
    : null;

  if (!result?.ok) {
    // Send them to the login page for the area they were heading to.
    const path = safeNextPath(next);
    const area = path ? areaFor(path) : null;
    const login = new URL(LOGIN[area ?? "client"], origin);
    if (path && area) login.searchParams.set("next", path);

    const response = NextResponse.redirect(login);
    clearSessionCookies(response.cookies);
    return response;
  }

  const response = NextResponse.redirect(
    new URL(destinationFor(result.actor.role, next), origin),
  );
  writeSessionCookies(response.cookies, result.tokens);
  return response;
}
