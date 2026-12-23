import "dotenv/config";
import { randomBytes } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";
import { hashPassword } from "../lib/auth/password";
import { sha256Hex } from "../lib/security/crypto";

// Demo fixtures: one staff account and one onboarded client, enough to sign in
// to both sides of the app. Safe to run repeatedly — it upserts by email and
// leaves an existing password alone unless SEED_*_PASSWORD is set.
//
// Later phases add to this file (an open invite, an intake form, documents,
// a pending approval) as the features they demo are built.

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("Set DATABASE_URL (or DIRECT_URL) in .env before seeding.");
  process.exit(1);
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

/** The configured password, or a random one that is printed once. */
function passwordFor(envName: string): { password: string; generated: boolean } {
  const configured = process.env[envName]?.trim();
  if (configured) return { password: configured, generated: false };
  return { password: randomBytes(12).toString("base64url"), generated: true };
}

async function seedAdmin() {
  const email = (process.env.SEED_ADMIN_EMAIL || "admin@example.com").trim().toLowerCase();
  const existing = await db.adminUser.findUnique({ where: { email } });
  const { password, generated } = passwordFor("SEED_ADMIN_PASSWORD");

  if (existing && generated) {
    console.log(`Staff   ${email} — already exists, password unchanged`);
    return existing;
  }

  const passwordHash = await hashPassword(password);
  const admin = await db.adminUser.upsert({
    where: { email },
    update: { passwordHash },
    create: { email, name: "Practice Admin", passwordHash },
  });

  console.log(`Staff   ${email} — password: ${generated ? password : "(from SEED_ADMIN_PASSWORD)"}`);
  return admin;
}

async function seedClient(invitedById: string) {
  const email = (process.env.SEED_CLIENT_EMAIL || "client@example.com").trim().toLowerCase();
  const existing = await db.client.findUnique({ where: { email } });
  const { password, generated } = passwordFor("SEED_CLIENT_PASSWORD");

  if (existing && generated) {
    console.log(`Client  ${email} — already exists, password unchanged`);
    return existing;
  }

  const passwordHash = await hashPassword(password);
  const client = await db.client.upsert({
    where: { email },
    update: { passwordHash },
    create: { email, name: "Alex Morgan", passwordHash },
  });

  // The invite this client would have accepted, already used up.
  if (!existing) {
    const now = new Date();
    await db.clientInvite.create({
      data: {
        email,
        tokenHash: sha256Hex(randomBytes(32).toString("base64url")),
        status: "link_opened",
        expiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
        clientId: client.id,
        invitedById,
        openedAt: now,
        consumedAt: now,
      },
    });
    await db.auditLog.create({
      data: {
        actorType: "system",
        action: "seed.client_created",
        targetType: "client",
        targetId: client.id,
      },
    });
  }

  console.log(`Client  ${email} — password: ${generated ? password : "(from SEED_CLIENT_PASSWORD)"}`);
  return client;
}

async function main() {
  const admin = await seedAdmin();
  await seedClient(admin.id);
  console.log("\nStaff sign in:  /admin/login\nClient sign in: /login");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
