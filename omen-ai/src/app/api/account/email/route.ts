import { z } from "zod";
import { route, parseBody, json, HttpError } from "@/lib/http";
import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/auth";

const schema = z.object({ email: z.string().trim().toLowerCase().email().max(254), password: z.string().min(1).max(200) });

export const POST = route({ limit: [5, 15 * 60_000] }, async (req, { user }) => {
  const b = await parseBody(req, schema);
  if (!verifyPassword(b.password, user.password_hash)) throw new HttpError(401, "Current password is incorrect.");
  if (db.prepare("SELECT 1 FROM users WHERE email = ? AND id != ?").get(b.email, user.id)) throw new HttpError(409, "That email is already in use.");
  db.prepare("UPDATE users SET email = ? WHERE id = ?").run(b.email, user.id);
  return json({ ok: true, email: b.email });
});
