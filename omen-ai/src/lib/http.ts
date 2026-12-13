import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUserRow, type UserRow } from "./auth";
import { rateLimit } from "./rate-limit";
import { db, now } from "./db";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public extra?: Record<string, unknown>,
  ) {
    super(message);
  }
}

export const json = (data: unknown, init?: ResponseInit) => NextResponse.json(data, init);

export function clientIp(req: NextRequest) {
  return (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
}

/** CSRF defence: state-changing requests must come from our own origin. */
function checkOrigin(req: NextRequest) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return;
  const origin = req.headers.get("origin");
  if (!origin) return; // non-browser clients; cookie is SameSite=Lax anyway
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new HttpError(403, "Bad origin");
  }
  const allowed = new Set([host]);
  if (process.env.APP_URL) allowed.add(new URL(process.env.APP_URL).host);
  if (!allowed.has(originHost)) throw new HttpError(403, "Cross-origin request blocked");
}

export async function parseBody<T extends z.ZodTypeAny>(req: NextRequest, schema: T): Promise<z.infer<T>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new HttpError(400, "Invalid JSON body");
  }
  const r = schema.safeParse(raw);
  if (!r.success) {
    const first = r.error.issues[0];
    throw new HttpError(400, first ? `${first.path.join(".") || "input"}: ${first.message}` : "Invalid input");
  }
  return r.data;
}

type Ctx<P> = { params: Promise<P> };

type Opts = { auth?: boolean; admin?: boolean; limit?: [number, number] };

/** Wraps a route handler with origin checks, auth, rate limiting and error mapping. */
export function route<P = Record<string, string>>(
  opts: Opts & { auth: false },
  fn: (req: NextRequest, ctx: { user: UserRow | null; params: P }) => Promise<Response>,
): (req: NextRequest, ctx: Ctx<P>) => Promise<Response>;
export function route<P = Record<string, string>>(
  opts: Opts,
  fn: (req: NextRequest, ctx: { user: UserRow; params: P }) => Promise<Response>,
): (req: NextRequest, ctx: Ctx<P>) => Promise<Response>;
export function route<P>(
  opts: Opts,
  fn: (req: NextRequest, ctx: { user: UserRow; params: P }) => Promise<Response>,
) {
  return async (req: NextRequest, ctx: Ctx<P>) => {
    try {
      checkOrigin(req);
      const user = await getCurrentUserRow();
      if (opts.auth !== false && !user) throw new HttpError(401, "Not signed in");
      if (opts.admin && user?.role !== "admin") throw new HttpError(403, "Moderator access required");
      if (opts.limit) {
        const key = `${req.nextUrl.pathname}:${req.method}:${user?.id || clientIp(req)}`;
        const rl = rateLimit(key, opts.limit[0], opts.limit[1]);
        if (!rl.ok)
          return json(
            { error: `Too many requests. Try again in ${rl.retryAfter}s.` },
            { status: 429, headers: { "Retry-After": String(rl.retryAfter) } },
          );
      }
      if (user) {
        // cheap presence heartbeat
        if (now() - user.last_seen > 30_000) db.prepare("UPDATE users SET last_seen = ? WHERE id = ?").run(now(), user.id);
      }
      const params = ctx?.params ? await ctx.params : ({} as P);
      return await fn(req, { user: user as UserRow, params });
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message, ...e.extra }, { status: e.status });
      console.error("[omen] unhandled API error", e);
      return json({ error: "Something went wrong on our side." }, { status: 500 });
    }
  };
}

/** Normalises user text: trims, strips control characters (keeps newlines/tabs). */
export const cleanText = (max: number, min = 0) =>
  z
    .string()
    .transform((s) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim())
    .pipe(z.string().min(min, min ? `must be at least ${min} characters` : undefined).max(max, `must be at most ${max} characters`));

export const safeUrl = z
  .string()
  .trim()
  .max(2000)
  .refine((u) => {
    if (u === "") return true;
    try {
      const p = new URL(u).protocol;
      return p === "https:" || p === "http:";
    } catch {
      return false;
    }
  }, "must be an http(s) URL");
