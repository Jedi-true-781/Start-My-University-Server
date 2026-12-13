import { z } from "zod";
import { route, parseBody, json, HttpError, clientIp } from "@/lib/http";
import { burnPasswordCheck, createSession, verifyPassword, type UserRow } from "@/lib/auth";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";

const schema = z.object({ identifier: z.string().trim().min(1).max(254), password: z.string().min(1).max(200) });

export const POST = route({ auth: false }, async (req) => {
  const body = await parseBody(req, schema);
  const ipRl = rateLimit(`login-ip:${clientIp(req)}`, 30, 15 * 60_000);
  const idRl = rateLimit(`login-id:${body.identifier.toLowerCase()}`, 8, 15 * 60_000);
  if (!ipRl.ok || !idRl.ok) throw new HttpError(429, "Too many login attempts. Please wait a few minutes.");
  const user = db.prepare("SELECT * FROM users WHERE email = ? OR username = ?").get(body.identifier, body.identifier) as
    | UserRow
    | undefined;
  if (!user) {
    burnPasswordCheck(body.password);
    throw new HttpError(401, "Incorrect email/username or password.");
  }
  if (!verifyPassword(body.password, user.password_hash)) throw new HttpError(401, "Incorrect email/username or password.");
  if (user.banned) throw new HttpError(403, "This account has been suspended by a moderator.");
  await createSession(user.id);
  return json({ ok: true });
});
