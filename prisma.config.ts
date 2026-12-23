import "dotenv/config";
import { defineConfig } from "prisma/config";

// The Prisma CLI (migrate, db seed, studio) connects with DIRECT_URL when it is
// set, because migrations need a session-level connection and Supabase's
// transaction pooler (port 6543) does not provide one. The running app uses
// DATABASE_URL instead — see lib/db.ts.
//
// `prisma generate` needs no database, so a missing URL is allowed here and
// only fails when a command actually tries to connect.
const url = process.env.DIRECT_URL || process.env.DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  ...(url ? { datasource: { url } } : {}),
});
