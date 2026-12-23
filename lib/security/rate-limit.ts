import "server-only";
import { db } from "@/lib/db";
import { sha256Hex } from "@/lib/security/crypto";

export type RateLimitRule = {
  /** Namespace for the counter, e.g. "login:ip". */
  name: string;
  limit: number;
  windowSeconds: number;
};

export type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
};

/**
 * Counts one attempt against a fixed-window limit and reports whether it is
 * allowed. Counters live in Postgres, so the limit holds across serverless
 * instances; the increment is a single atomic upsert.
 *
 * `subject` (an IP address, an email) is hashed into the key, so the bucket
 * table holds no personal data.
 */
export async function consumeRateLimit(
  rule: RateLimitRule,
  subject: string,
): Promise<RateLimitResult> {
  const windowMs = rule.windowSeconds * 1000;
  const now = Date.now();
  const windowStart = new Date(Math.floor(now / windowMs) * windowMs);
  const key = `${rule.name}:${sha256Hex(subject)}`;

  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "rate_limit_buckets" ("key", "window_start", "count")
    VALUES (${key}, ${windowStart}, 1)
    ON CONFLICT ("key", "window_start")
    DO UPDATE SET "count" = "rate_limit_buckets"."count" + 1
    RETURNING "count"
  `;

  // Opportunistic cleanup: roughly one call in fifty deletes day-old windows.
  if (Math.random() < 0.02) {
    void db.rateLimitBucket
      .deleteMany({ where: { windowStart: { lt: new Date(now - 24 * 60 * 60 * 1000) } } })
      .catch(() => undefined);
  }

  const count = Number(rows[0]?.count ?? 1);
  return {
    allowed: count <= rule.limit,
    retryAfterSeconds: Math.max(1, Math.ceil((windowStart.getTime() + windowMs - now) / 1000)),
  };
}
