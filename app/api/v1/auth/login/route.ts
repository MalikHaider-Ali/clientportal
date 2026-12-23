import { NextResponse } from "next/server";
import { ApiError } from "@/lib/api/errors";
import { route } from "@/lib/api/route";
import { writeAudit } from "@/lib/audit";
import { writeSessionCookies } from "@/lib/auth/cookies";
import { verifyPassword } from "@/lib/auth/password";
import { startSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { loginSchema } from "@/lib/validation/auth";

const WINDOW_SECONDS = 15 * 60;

/**
 * POST /api/v1/auth/login — exchange email + password for a session.
 *
 * Limited per IP (the wrapper) and per account (below), so neither one address
 * trying many accounts nor many addresses trying one account gets far.
 */
export const POST = route(
  {
    auth: "public",
    body: loginSchema,
    rateLimit: { name: "login:ip", limit: 30, windowSeconds: WINDOW_SECONDS },
  },
  async ({ body, ip, userAgent }) => {
    const { email, password, role } = body;

    const perAccount = await consumeRateLimit(
      { name: "login:account", limit: 8, windowSeconds: WINDOW_SECONDS },
      `${role}:${email}`,
    );
    if (!perAccount.allowed) throw ApiError.rateLimited(perAccount.retryAfterSeconds);

    const select = { id: true, name: true, email: true, passwordHash: true };
    const account =
      role === "admin"
        ? await db.adminUser.findUnique({ where: { email }, select })
        : await db.client.findUnique({ where: { email }, select });

    // Always runs a bcrypt comparison, account or not, so timing reveals nothing.
    const passwordOk = await verifyPassword(password, account?.passwordHash);

    if (!account || !passwordOk) {
      await writeAudit({
        actor: { type: "system" },
        action: "auth.login_failed",
        metadata: { email, role, ip },
      });
      // One message for every failure: never say whether the email exists.
      throw new ApiError(401, "invalid_credentials", "Email or password is incorrect.");
    }

    const tokens = await startSession({ id: account.id, role }, { ip, userAgent });

    await writeAudit({
      actor: { type: role, id: account.id },
      action: "auth.login_succeeded",
      metadata: { ip },
    });

    const response = NextResponse.json({
      user: { id: account.id, name: account.name, email: account.email, role },
    });
    writeSessionCookies(response.cookies, tokens);
    return response;
  },
);
