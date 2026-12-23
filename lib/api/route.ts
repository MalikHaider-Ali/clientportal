import "server-only";
import { unstable_rethrow } from "next/navigation";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { ApiError } from "@/lib/api/errors";
import { cookieNames } from "@/lib/auth/cookies";
import { checkCsrf } from "@/lib/auth/csrf";
import { verifyAccessToken, type Role } from "@/lib/auth/jwt";
import { db } from "@/lib/db";
import {
  consumeRateLimit,
  type RateLimitRule,
} from "@/lib/security/rate-limit";

/**
 * Who may call a route:
 * - "public": no session needed (login, invite acceptance).
 * - "client" / "admin": a session of exactly that role.
 * - "any": either role.
 */
export type AuthMode = "public" | "client" | "admin" | "any";

/**
 * The authenticated caller. For a client, `id` is the clients.id that every
 * query in the handler must be scoped to.
 */
export type Actor = { id: string; role: Role; familyId: string };

type ActorFor<A extends AuthMode> = A extends "public"
  ? Actor | null
  : A extends "client"
    ? Actor & { role: "client" }
    : A extends "admin"
      ? Actor & { role: "admin" }
      : Actor;

type RouteOptions<A extends AuthMode, B extends z.ZodType | undefined> = {
  auth: A;
  /** Zod schema for the JSON body. Omit for routes without one (or multipart routes). */
  body?: B;
  /** Checked per client IP before the handler runs. */
  rateLimit?: RateLimitRule;
  /**
   * CSRF protection applies to every non-GET request by default. Only switch
   * it off for a route that cannot be driven by a browser session.
   */
  csrf?: boolean;
};

type HandlerArgs<A extends AuthMode, B extends z.ZodType | undefined> = {
  request: NextRequest;
  params: Record<string, string>;
  actor: ActorFor<A>;
  body: B extends z.ZodType ? z.infer<B> : undefined;
  ip: string;
  userAgent: string | null;
};

type SegmentContext = {
  params: Promise<Record<string, string | string[] | undefined>>;
};

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const MAX_JSON_BYTES = 100 * 1024;

/**
 * Wraps a Route Handler so that every /api/v1 endpoint gets the same
 * treatment in the same order: CSRF check, rate limit, authentication and
 * role check, body validation, then uniform error responses. Routes declare
 * what they need; none can forget a step.
 */
export function route<A extends AuthMode, B extends z.ZodType | undefined = undefined>(
  options: RouteOptions<A, B>,
  handler: (args: HandlerArgs<A, B>) => Promise<Response>,
) {
  return async (request: NextRequest, segment: SegmentContext): Promise<Response> => {
    try {
      if (!SAFE_METHODS.has(request.method) && options.csrf !== false) {
        const csrf = checkCsrf(request);
        if (!csrf.ok) {
          throw new ApiError(403, "csrf_failed", "Request blocked. Refresh the page and try again.");
        }
      }

      const ip = getClientIp(request);

      if (options.rateLimit) {
        const result = await consumeRateLimit(options.rateLimit, ip);
        if (!result.allowed) throw ApiError.rateLimited(result.retryAfterSeconds);
      }

      const actor = await authenticate(request, options.auth);
      const body = options.body ? await parseJsonBody(request, options.body) : undefined;

      return await handler({
        request,
        params: flattenParams(await segment.params),
        actor: actor as ActorFor<A>,
        body: body as HandlerArgs<A, B>["body"],
        ip,
        userAgent: request.headers.get("user-agent"),
      });
    } catch (error) {
      // Next.js signals redirects, notFound() and prerender bail-outs by
      // throwing. Those must reach the framework, not become a 500.
      unstable_rethrow(error);
      return errorResponse(error);
    }
  };
}

async function authenticate(request: NextRequest, mode: AuthMode): Promise<Actor | null> {
  const claims = await verifyAccessToken(request.cookies.get(cookieNames().access)?.value);

  if (!claims) {
    if (mode === "public") return null;
    throw ApiError.unauthenticated();
  }

  if ((mode === "client" || mode === "admin") && claims.role !== mode) {
    throw ApiError.forbidden();
  }

  // The token proves who signed in; this confirms the account still exists.
  const where = { id: claims.sub };
  const account =
    claims.role === "admin"
      ? await db.adminUser.findUnique({ where, select: { id: true } })
      : await db.client.findUnique({ where, select: { id: true } });

  if (!account) {
    if (mode === "public") return null;
    throw ApiError.unauthenticated();
  }

  return { id: claims.sub, role: claims.role, familyId: claims.fam };
}

async function parseJsonBody<S extends z.ZodType>(
  request: NextRequest,
  schema: S,
): Promise<z.infer<S>> {
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_JSON_BYTES) {
    throw new ApiError(413, "payload_too_large", "Request body is too large.");
  }

  let json: unknown;
  try {
    const text = await request.text();
    if (text.length > MAX_JSON_BYTES) {
      throw new ApiError(413, "payload_too_large", "Request body is too large.");
    }
    json = JSON.parse(text);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(400, "invalid_json", "Request body must be valid JSON.");
  }

  return parseWith(schema, json);
}

/** Validates any input against a Zod schema, throwing a 422 with per-field messages. */
export function parseWith<S extends z.ZodType>(schema: S, input: unknown): z.infer<S> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const flat = z.flattenError(result.error);
    throw new ApiError(
      422,
      "validation_failed",
      flat.formErrors[0] ?? "Some fields need attention.",
      { fields: flat.fieldErrors as Record<string, string[]> },
    );
  }
  return result.data;
}

function flattenParams(
  params: Record<string, string | string[] | undefined>,
): Record<string, string> {
  const flat: Record<string, string> = {};
  for (const [name, value] of Object.entries(params ?? {})) {
    if (typeof value === "string") flat[name] = value;
    else if (Array.isArray(value)) flat[name] = value.join("/");
  }
  return flat;
}

/**
 * The caller's IP as reported by the hosting platform's proxy. On Vercel (and
 * any single trusted reverse proxy) the first x-forwarded-for entry is the
 * client. If you self-host without such a proxy this header is
 * client-controlled — terminate it at your load balancer.
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip")?.trim() || "unknown";
}

export function errorResponse(error: unknown): Response {
  if (error instanceof ApiError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
          ...(error.options.fields ? { fields: error.options.fields } : {}),
        },
      },
      { status: error.status, headers: error.options.headers },
    );
  }

  console.error("[api] unhandled error", error);
  return NextResponse.json(
    { error: { code: "internal_error", message: "Something went wrong. Please try again." } },
    { status: 500 },
  );
}
