import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { env } from "@/lib/env";
import { deriveKey } from "@/lib/security/crypto";

// This module is imported by proxy.ts, so it must stay free of database access.

export type Role = "admin" | "client";

export type AccessClaims = {
  /** The admin_users.id or clients.id this session belongs to. */
  sub: string;
  role: Role;
  /** Refresh-token family id, i.e. the login this access token came from. */
  fam: string;
  /** Expiry, seconds since epoch. */
  exp: number;
};

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;

const ISSUER = "client-portal";
const AUDIENCE = "client-portal";

function key(): Uint8Array {
  return deriveKey(env().JWT_SECRET, "access-token");
}

export function signAccessToken(claims: {
  sub: string;
  role: Role;
  fam: string;
}): Promise<string> {
  return new SignJWT({ role: claims.role, fam: claims.fam })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(claims.sub)
    // Unique per token, so two issued in the same second are still distinct.
    .setJti(crypto.randomUUID())
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_TTL_SECONDS}s`)
    .sign(key());
}

/** Returns the claims, or null when the token is missing, expired or tampered with. */
export async function verifyAccessToken(
  token: string | undefined,
): Promise<AccessClaims | null> {
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, key(), {
      algorithms: ["HS256"],
      issuer: ISSUER,
      audience: AUDIENCE,
    });

    const { sub, role, fam, exp } = payload;
    if (
      typeof sub !== "string" ||
      (role !== "admin" && role !== "client") ||
      typeof fam !== "string" ||
      typeof exp !== "number"
    ) {
      return null;
    }

    return { sub, role, fam, exp };
  } catch {
    return null;
  }
}
