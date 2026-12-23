import { NextResponse, type NextRequest } from "next/server";
import { cookieNames, writeCsrfCookie } from "@/lib/auth/cookies";
import { isValidCsrfToken, issueCsrfToken } from "@/lib/auth/csrf";
import { verifyAccessToken } from "@/lib/auth/jwt";
import { areaFor, HOME, LOGIN } from "@/lib/auth/redirects";

/**
 * Runs before every page and API request. It does three cheap things and
 * never touches the database:
 *
 * 1. Keeps signed-out visitors out of /portal and /admin (an optimistic check
 *    on the access-token signature — pages and API routes re-check properly).
 * 2. Sends a page request whose access token has expired through
 *    /api/v1/auth/refresh, so a session renews without the user noticing.
 * 3. Makes sure the browser holds a CSRF token.
 */

/** Renew slightly early so a token cannot expire between here and the page render. */
const RENEW_BEFORE_EXPIRY_SECONDS = 30;

/** Public entry pages, and the signed-in home each one leads to. */
const SIGN_IN_PAGES: Record<string, string | null> = {
  "/": null,
  "/login": HOME.client,
  "/admin/login": HOME.admin,
};

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const names = cookieNames();

  const response = pathname.startsWith("/api/")
    ? NextResponse.next()
    : await routePage(request, pathname, search, names);

  if (!isValidCsrfToken(request.cookies.get(names.csrf)?.value)) {
    writeCsrfCookie(response.cookies, issueCsrfToken());
  }

  return response;
}

async function routePage(
  request: NextRequest,
  pathname: string,
  search: string,
  names: ReturnType<typeof cookieNames>,
): Promise<NextResponse> {
  const claims = await verifyAccessToken(request.cookies.get(names.access)?.value);
  const now = Math.floor(Date.now() / 1000);
  const session = claims && claims.exp - now > RENEW_BEFORE_EXPIRY_SECONDS ? claims : null;
  const canRenew = !session && request.cookies.has(names.refresh);

  const area = areaFor(pathname);

  if (area) {
    if (session) {
      // Signed in, but to the other side of the app: send them to their own home.
      return session.role === area
        ? NextResponse.next()
        : NextResponse.redirect(new URL(HOME[session.role], request.url));
    }

    const destination = pathname + search;
    if (canRenew) {
      const refresh = new URL("/api/v1/auth/refresh", request.url);
      refresh.searchParams.set("next", destination);
      return NextResponse.redirect(refresh);
    }

    const login = new URL(LOGIN[area], request.url);
    login.searchParams.set("next", destination);
    return NextResponse.redirect(login);
  }

  if (Object.hasOwn(SIGN_IN_PAGES, pathname)) {
    if (session) {
      return NextResponse.redirect(new URL(HOME[session.role], request.url));
    }
    if (canRenew) {
      // A returning visitor with a live refresh token skips the sign-in form.
      // If renewal fails, the refresh route clears the cookie and returns them
      // to the sign-in page they came from, so this cannot loop.
      const refresh = new URL("/api/v1/auth/refresh", request.url);
      const home = SIGN_IN_PAGES[pathname];
      if (home) refresh.searchParams.set("next", home);
      return NextResponse.redirect(refresh);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Everything except Next.js internals and static image files.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
