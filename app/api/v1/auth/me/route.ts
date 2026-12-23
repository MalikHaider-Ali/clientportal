import { NextResponse } from "next/server";
import { ApiError } from "@/lib/api/errors";
import { route } from "@/lib/api/route";
import { db } from "@/lib/db";

/** GET /api/v1/auth/me — the signed-in account. */
export const GET = route({ auth: "any" }, async ({ actor }) => {
  const select = { id: true, name: true, email: true };
  const account =
    actor.role === "admin"
      ? await db.adminUser.findUnique({ where: { id: actor.id }, select })
      : await db.client.findUnique({ where: { id: actor.id }, select });

  if (!account) throw ApiError.unauthenticated();

  return NextResponse.json({ user: { ...account, role: actor.role } });
});
