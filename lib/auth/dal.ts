import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cookieNames } from "@/lib/auth/cookies";
import { verifyAccessToken, type AccessClaims } from "@/lib/auth/jwt";
import { LOGIN } from "@/lib/auth/redirects";
import { db } from "@/lib/db";

// Data Access Layer for Server Components. Every page that shows private data
// starts from requireClient() or requireAdmin(); nothing reads the session
// cookie directly. These read cookies, so under Cache Components they must be
// called inside a <Suspense> boundary.

export type CurrentClient = { id: string; name: string; email: string };
export type CurrentAdmin = { id: string; name: string; email: string };

/** The verified session claims, or null. Memoised for the duration of one render. */
export const getSession = cache(async (): Promise<AccessClaims | null> => {
  const store = await cookies();
  return verifyAccessToken(store.get(cookieNames().access)?.value);
});

/**
 * The signed-in client, or a redirect to the client login page. The returned
 * id is the only client id a page may query with.
 */
export const requireClient = cache(async (): Promise<CurrentClient> => {
  const session = await getSession();
  if (!session || session.role !== "client") redirect(LOGIN.client);

  const client = await db.client.findUnique({
    where: { id: session.sub },
    select: { id: true, name: true, email: true },
  });
  if (!client) redirect(LOGIN.client);

  return client;
});

/** The signed-in staff member, or a redirect to the staff login page. */
export const requireAdmin = cache(async (): Promise<CurrentAdmin> => {
  const session = await getSession();
  if (!session || session.role !== "admin") redirect(LOGIN.admin);

  const admin = await db.adminUser.findUnique({
    where: { id: session.sub },
    select: { id: true, name: true, email: true },
  });
  if (!admin) redirect(LOGIN.admin);

  return admin;
});
