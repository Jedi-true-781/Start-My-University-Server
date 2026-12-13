import { z } from "zod";
import { route, parseBody, json, HttpError } from "@/lib/http";
import { db, now } from "@/lib/db";
import { hashPassword, sha256 } from "@/lib/auth";

const schema = z.object({ token: z.string().min(10).max(200), password: z.string().min(8).max(200) });

export const POST = route({ auth: false, limit: [10, 15 * 60_000] }, async (req) => {
  const { token, password } = await parseBody(req, schema);
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) throw new HttpError(400, "Password must contain a letter and a number.");
  const row = db.prepare("SELECT * FROM password_resets WHERE token_hash = ?").get(sha256(token)) as
    | { user_id: string; expires_at: number; used: number }
    | undefined;
  if (!row || row.used || row.expires_at < now()) throw new HttpError(400, "This reset link is invalid or has expired.");
  db.transaction(() => {
    db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hashPassword(password), row.user_id);
    db.prepare("UPDATE password_resets SET used = 1 WHERE user_id = ?").run(row.user_id);
    db.prepare("DELETE FROM sessions WHERE user_id = ?").run(row.user_id); // sign out everywhere
  })();
  return json({ ok: true });
});
