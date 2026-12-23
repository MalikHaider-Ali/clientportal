import "server-only";
import { db } from "@/lib/db";
import { writeAudit } from "@/lib/audit";
import { signAccessToken, type Role } from "@/lib/auth/jwt";
import { REFRESH_TOKEN_TTL_SECONDS } from "@/lib/auth/cookies";
import { randomToken, sha256Hex } from "@/lib/security/crypto";

export type SessionTokens = { accessToken: string; refreshToken: string };
export type RequestMeta = { ip: string; userAgent: string | null };

/**
 * How long an already-rotated refresh token is still honoured. Several
 * requests can leave the browser at once carrying the same token (parallel API
 * calls, link prefetches); only one of them wins the rotation, and without this
 * window the others would look like token theft and sign the user out.
 */
const ROTATION_GRACE_MS = 30_000;

function refreshExpiry(): Date {
  return new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000);
}

async function issueTokens(
  actor: { id: string; role: Role },
  familyId: string,
  meta: RequestMeta,
): Promise<SessionTokens> {
  const refreshToken = randomToken();

  await db.refreshToken.create({
    data: {
      familyId,
      tokenHash: sha256Hex(refreshToken),
      actorType: actor.role,
      actorId: actor.id,
      expiresAt: refreshExpiry(),
      ip: meta.ip,
      userAgent: meta.userAgent?.slice(0, 500) ?? null,
    },
  });

  const accessToken = await signAccessToken({
    sub: actor.id,
    role: actor.role,
    fam: familyId,
  });

  return { accessToken, refreshToken };
}

/** Starts a new login: a fresh token family, one refresh token, one access token. */
export function startSession(
  actor: { id: string; role: Role },
  meta: RequestMeta,
): Promise<SessionTokens> {
  return issueTokens(actor, crypto.randomUUID(), meta);
}

export type RotationResult =
  | { ok: true; tokens: SessionTokens; actor: { id: string; role: Role } }
  | { ok: false; reason: "unknown" | "expired" | "revoked" | "reused" | "actor_gone" };

/**
 * Exchanges a refresh token for a new access + refresh pair. Each refresh
 * token works once. Presenting one that was already rotated (outside the short
 * grace window) means it was copied, so the whole family is revoked.
 */
export async function rotateSession(
  refreshToken: string,
  meta: RequestMeta,
): Promise<RotationResult> {
  const record = await db.refreshToken.findUnique({
    where: { tokenHash: sha256Hex(refreshToken) },
  });

  if (!record) return { ok: false, reason: "unknown" };
  if (record.revokedAt) return { ok: false, reason: "revoked" };
  if (record.expiresAt <= new Date()) return { ok: false, reason: "expired" };
  if (record.actorType === "system") return { ok: false, reason: "unknown" };

  const actor = { id: record.actorId, role: record.actorType };

  if (record.rotatedAt) {
    const withinGrace = Date.now() - record.rotatedAt.getTime() <= ROTATION_GRACE_MS;
    if (!withinGrace) {
      await revokeFamily(record.familyId);
      await writeAudit({
        actor: { type: actor.role, id: actor.id },
        action: "auth.refresh_token_reuse_detected",
        target: { type: "refresh_token_family", id: record.familyId },
        metadata: { ip: meta.ip },
      });
      return { ok: false, reason: "reused" };
    }
  } else {
    // Claim the rotation. If a concurrent request got there first, count is 0
    // and this request simply continues inside the grace window.
    await db.refreshToken.updateMany({
      where: { id: record.id, rotatedAt: null },
      data: { rotatedAt: new Date() },
    });
  }

  if (!(await actorExists(actor))) {
    await revokeFamily(record.familyId);
    return { ok: false, reason: "actor_gone" };
  }

  const tokens = await issueTokens(actor, record.familyId, meta);
  return { ok: true, tokens, actor };
}

/** Signs out one login: every refresh token in the family stops working. */
export async function revokeFamily(familyId: string): Promise<void> {
  await db.refreshToken.updateMany({
    where: { familyId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

/** Resolves the family of a refresh token, for logout when the access token has expired. */
export async function findFamilyByRefreshToken(
  refreshToken: string,
): Promise<{ familyId: string; actor: { id: string; role: Role } } | null> {
  const record = await db.refreshToken.findUnique({
    where: { tokenHash: sha256Hex(refreshToken) },
    select: { familyId: true, actorId: true, actorType: true },
  });
  if (!record || record.actorType === "system") return null;
  return {
    familyId: record.familyId,
    actor: { id: record.actorId, role: record.actorType },
  };
}

async function actorExists(actor: { id: string; role: Role }): Promise<boolean> {
  const where = { id: actor.id };
  const found =
    actor.role === "admin"
      ? await db.adminUser.findUnique({ where, select: { id: true } })
      : await db.client.findUnique({ where, select: { id: true } });
  return found !== null;
}
