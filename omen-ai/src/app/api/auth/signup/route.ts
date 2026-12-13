import { z } from "zod";
import { route, parseBody, json, HttpError } from "@/lib/http";
import { createSession, createUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/http";

const schema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  username: z
    .string()
    .trim()
    .min(3, "must be at least 3 characters")
    .max(20, "must be at most 20 characters")
    .regex(/^[a-zA-Z0-9_]+$/, "may only contain letters, numbers and underscores"),
  password: z.string().min(8, "must be at least 8 characters").max(200),
});

export const POST = route({ auth: false }, async (req) => {
  const rl = rateLimit(`signup:${clientIp(req)}`, 5, 60 * 60_000);
  if (!rl.ok) throw new HttpError(429, "Too many sign-ups from this network. Try again later.");
  const body = await parseBody(req, schema);
  if (!/[a-zA-Z]/.test(body.password) || !/[0-9]/.test(body.password))
    throw new HttpError(400, "password: must contain at least one letter and one number");
  const exists = db.prepare("SELECT email, username FROM users WHERE email = ? OR username = ?").get(body.email, body.username) as
    | { email: string; username: string }
    | undefined;
  if (exists) throw new HttpError(409, exists.email.toLowerCase() === body.email ? "An account with that email already exists." : "That username is taken.");
  const id = createUser(body);
  await createSession(id);
  return json({ ok: true });
});
