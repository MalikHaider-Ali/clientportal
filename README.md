# Client Onboarding, Document & Approval Portal

A portal for a US/UK tax practice: staff invite a client by email, the client
sets up an account, says what they need, uploads documents, and approves or
signs what the practice prepares. Documents are stored in Google Drive.

## Status

Phase 1 is being built in six steps. Each is checked off when it works end to end.

| Step | Scope | State |
| --- | --- | --- |
| a | Database schema, Supabase connection, sign-in and sessions | Done |
| b | Invite by email, onboarding link, set password | Not started |
| c | Client information form and document checklist | Not started |
| d | Google Drive storage, upload and sorting | Not started |
| e | Document approval workflow | Not started |
| f | E-signature | Not started |

What works today: staff and clients can sign in and out, sessions renew
themselves, and every table for the later steps exists.

### Design preview (UI only)

Every screen for steps b to f has been built ahead of its backend so the whole
design can be reviewed. Apart from the two sign-in pages, these screens show
sample data from `lib/mock/data.ts`, and their buttons wait briefly and then
confirm without saving, sending or uploading anything. A pill at the bottom of
each one says so.

- Open `/preview` for a list of every screen and each of its states.
- `design-review/` holds a screenshot of each, at desktop and phone widths.
- Staff screens need the staff sign-in and client screens the client sign-in
  (the `SEED_*` accounts). A browser holds one session, so sign out to switch.

Each step replaces its sample data with real queries. When the last one is
done, delete `lib/mock/`, `lib/client/stub.ts`, `components/preview-notice.tsx`,
`app/preview/` and `design-review/`.

## Stack

- Next.js 16 (App Router, Cache Components) and TypeScript
- Tailwind CSS v4, with the design tokens in `app/globals.css`
- PostgreSQL on Supabase through Prisma 7 (`@prisma/adapter-pg`)
- Zod for input validation
- `jose` (JWT) and `bcrypt` for sessions and passwords

Prisma is pinned to 7.10.1. Prisma 8 was published the day this was set up and
restructures the toolchain; upgrade deliberately, not through `npm audit fix --force`.

## Environment variables

Copy `.env.example` to `.env` and fill it in. `.env` is git-ignored.

| Variable | Needed | What it is |
| --- | --- | --- |
| `DATABASE_URL` | Now | Supabase pooled connection string (Transaction pooler, port 6543). Used by the running app. |
| `DIRECT_URL` | Now | Supabase session connection string (Session pooler or Direct, port 5432). Used only by the Prisma CLI for migrations and seeding. |
| `JWT_SECRET` | Now | At least 32 characters. Signs sessions, CSRF tokens and invite links. |
| `APP_URL` | Now | Public base URL, e.g. `http://localhost:3000`. Used in email links and the CSRF origin check. An `https://` value switches cookies to `Secure` with the `__Host-` prefix. |
| `NEXT_PUBLIC_PRACTICE_NAME` | Optional | Name shown in the header, page titles and emails. |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | Optional | Staff account created by the seed. |
| `SEED_CLIENT_EMAIL`, `SEED_CLIENT_PASSWORD` | Optional | Demo client created by the seed. |
| `EMAIL_PROVIDER`, `RESEND_API_KEY`, `EMAIL_FROM` | Step b | Transactional email. |
| `GOOGLE_SERVICE_ACCOUNT_JSON`, `GOOGLE_DRIVE_ROOT_FOLDER_ID`, `GOOGLE_IMPERSONATE_SUBJECT` | Step d | Google Drive service account. |

Generate a secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Both Supabase strings are under **Connect** in the Supabase dashboard. The app
has so far been run against a local Postgres only, not against Supabase.

## Running it

```bash
npm install          # also generates the Prisma client
npm run db:migrate   # applies prisma/migrations to the database in DIRECT_URL
npm run db:seed      # creates one staff account and one demo client
npm run dev          # http://localhost:3000
```

The seed prints the accounts it creates. If a `SEED_*_PASSWORD` is empty it
generates a random password and prints it once. It is safe to run again.

- Staff sign in at `/admin/login`
- Clients sign in at `/login`

### Without Supabase

`npx prisma dev --detach --name client-portal` starts a throwaway local
Postgres and prints its connection string. Put that string in both
`DATABASE_URL` and `DIRECT_URL`. Stop it with `npx prisma dev stop client-portal`.

### Other scripts

| Script | What it does |
| --- | --- |
| `npm run build` | Generates the Prisma client and builds for production |
| `npm run typecheck` | Generates route types and runs `tsc` |
| `npm run lint` | ESLint |
| `npm run db:migrate:dev` | Creates a new migration from schema changes (development) |
| `npm run db:studio` | Opens Prisma Studio |

## Database

The schema is `prisma/schema.prisma`. It has the seven tables from the PRD
(`clients`, `client_invites`, `intake_forms`, `client_documents`,
`document_approvals`, `signatures`, `audit_logs`) and three that the security
requirements need:

- `admin_users` — staff accounts, so there is someone to hold the admin role.
- `refresh_tokens` — hashed rotating refresh tokens.
- `rate_limit_buckets` — rate-limit counters, kept in Postgres so limits hold
  across serverless instances.

Status columns are Postgres enums. `client_id`, `email` and `token_hash` are indexed.

**Row Level Security is enabled on every table, with no policies.** Supabase
serves the `public` schema through an auto-generated REST API that anyone
holding the project's anon key can call; RLS with no policies shuts that door.
The app is unaffected because Prisma connects as the database owner. Prisma
does not manage RLS, so **every new table needs
`ALTER TABLE "<name>" ENABLE ROW LEVEL SECURITY;` added by hand to its migration.**

## How access is controlled

- **Passwords** are hashed with bcrypt (cost 12).
- **Sessions** are a 15-minute JWT access token and a 7-day refresh token, both
  in `HttpOnly`, `SameSite=Lax` cookies. Refresh tokens rotate on every use and
  only their SHA-256 hash is stored. Replaying one that was already rotated
  revokes that whole login.
- **`proxy.ts`** keeps signed-out visitors out of `/portal` and `/admin` and
  renews expired sessions. It is a convenience layer, not the security boundary.
- **Pages** get the signed-in account from `requireClient()` or `requireAdmin()`
  in `lib/auth/dal.ts`.
- **API routes** live under `app/api/v1` and are all built with `route()` from
  `lib/api/route.ts`. It applies, in order: CSRF check, rate limit,
  authentication and role check, Zod validation of the body, and uniform error
  responses. A client's `actor.id` is their `clients.id`; every query a client
  can trigger must filter on it.
- **CSRF**: state-changing requests must come from the app's own origin and
  carry a signed token in the `x-csrf-token` header that matches the CSRF cookie.
  `lib/client/api.ts` does this for browser code.
- **Audit**: `writeAudit()` in `lib/audit.ts` appends to `audit_logs`.
  Sign-ins, failed sign-ins, sign-outs and refresh-token reuse are logged today.

Not done yet: a Content-Security-Policy header (planned once the upload and
signature screens exist to test it against).

## Layout

```
app/                  pages and API routes
  api/v1/auth/        login, logout, refresh, me
  admin/              staff area (/admin/login is public)
  portal/             client area
  login/              client sign-in
components/           UI: buttons, fields, status badges, page frame
lib/
  api/                route() wrapper and API errors
  auth/               passwords, JWT, cookies, sessions, CSRF, page guards
  client/api.ts       browser helper for calling /api/v1
  security/           hashing helpers, rate limiting
  validation/         Zod schemas
  audit.ts  db.ts  env.ts
prisma/               schema, migrations, seed
proxy.ts              runs before every request
```

This project uses a Next.js version with breaking changes from earlier
releases. Read the guides in `node_modules/next/dist/docs/` before changing
routing, caching or `proxy.ts`. With Cache Components on, anything that reads
the session must render inside a `<Suspense>` boundary.
