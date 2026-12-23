import "server-only";
import { z } from "zod";

/**
 * Server environment, validated on first use rather than at import time so
 * `next build` can load modules without every secret present.
 *
 * Later phases extend this schema (email provider, Google Drive).
 */
const schema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_SECRET: z
    .string()
    .min(32, "JWT_SECRET must be at least 32 characters (use 32+ random bytes)"),
  APP_URL: z.url("APP_URL must be an absolute URL, e.g. http://localhost:3000"),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

export function env(): Env {
  if (cached) return cached;

  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(
      `Invalid or missing environment variables:\n${problems}\nSee .env.example.`,
    );
  }

  cached = parsed.data;
  return cached;
}

/** True when the app is served over HTTPS, which decides cookie hardening. */
export function isHttps(): boolean {
  return new URL(env().APP_URL).protocol === "https:";
}
