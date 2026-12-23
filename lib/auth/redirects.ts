import type { Role } from "@/lib/auth/jwt";

// Shared by proxy.ts and the auth routes. No database access here.

export const HOME: Record<Role, string> = { client: "/portal", admin: "/admin" };
export const LOGIN: Record<Role, string> = { client: "/login", admin: "/admin/login" };

/**
 * Which signed-in area a path belongs to, or null for public pages. Accepts a
 * bare pathname or a path with a query string.
 */
export function areaFor(path: string): Role | null {
  const pathname = path.split(/[?#]/, 1)[0];
  if (pathname === "/admin/login") return null;
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return "admin";
  if (pathname === "/portal" || pathname.startsWith("/portal/")) return "client";
  return null;
}

/**
 * Validates a post-login `next` destination. Only same-site page paths are
 * accepted, which closes off open redirects (`//evil.example`, `/\evil`,
 * absolute URLs) and redirects into the API.
 */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) {
    return null;
  }

  try {
    const base = "http://internal.invalid";
    const url = new URL(next, base);
    if (url.origin !== base || url.pathname.startsWith("/api/")) return null;
    return url.pathname + url.search;
  } catch {
    return null;
  }
}

/** Where to send someone after sign-in: their requested page if it suits their role. */
export function destinationFor(role: Role, next: string | null | undefined): string {
  const path = safeNextPath(next);
  if (path && areaFor(path) === role) return path;
  return HOME[role];
}
