import crypto from "node:crypto";
import { z } from "zod";
import { route, parseBody, json, clientIp } from "@/lib/http";
import { db, now } from "@/lib/db";
import { sha256 } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { sendMail, mailConfigured } from "@/lib/mailer";

const schema = z.object({ email: z.string().trim().toLowerCase().email().max(254) });

export const POST = route({ auth: false }, async (req) => {
  const { email } = await parseBody(req, schema);
  const rl = rateLimit(`forgot:${clientIp(req)}`, 5, 60 * 60_000);
  // Always answer the same way so the endpoint can't be used to discover accounts.
  const generic = json({ ok: true, delivery: mailConfigured() ? "email" : "console" });
  if (!rl.ok) return generic;
  const user = db.prepare("SELECT id, email FROM users WHERE email = ?").get(email) as { id: string; email: string } | undefined;
  if (!user) return generic;
  const token = crypto.randomBytes(32).toString("base64url");
  db.prepare("INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(sha256(token), user.id, now() + 60 * 60_000);
  const base = process.env.APP_URL || req.nextUrl.origin;
  await sendMail(
    user.email,
    "Reset your OMEN AI password",
    `Someone requested a password reset for your OMEN AI account.\n\nReset it here (valid for 1 hour):\n${base}/reset-password?token=${token}\n\nIf this wasn't you, ignore this email.`,
  ).catch((e) => console.error("[omen] reset mail failed", e));
  return generic;
});
