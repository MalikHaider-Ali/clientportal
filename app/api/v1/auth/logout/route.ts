import { NextResponse } from "next/server";
import { route } from "@/lib/api/route";
import { writeAudit } from "@/lib/audit";
import { clearSessionCookies, cookieNames } from "@/lib/auth/cookies";
import { findFamilyByRefreshToken, revokeFamily } from "@/lib/auth/session";

/**
 * POST /api/v1/auth/logout — end this login.
 *
 * Works even when the access token has already expired: the refresh cookie
 * identifies the login to revoke. Always clears the cookies.
 */
export const POST = route({ auth: "public" }, async ({ request, actor, ip }) => {
  const refreshToken = request.cookies.get(cookieNames().refresh)?.value;
  const fromRefresh = refreshToken ? await findFamilyByRefreshToken(refreshToken) : null;

  const familyId = actor?.familyId ?? fromRefresh?.familyId;
  const who = actor ?? fromRefresh?.actor;

  if (familyId) await revokeFamily(familyId);

  if (who) {
    await writeAudit({
      actor: { type: who.role, id: who.id },
      action: "auth.logout",
      metadata: { ip },
    });
  }

  const response = NextResponse.json({ ok: true });
  clearSessionCookies(response.cookies);
  return response;
});
