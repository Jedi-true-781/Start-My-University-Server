import { z } from "zod";
import { route, parseBody, json, HttpError } from "@/lib/http";
import { db } from "@/lib/db";
import { currentSessionId, hashPassword, verifyPassword } from "@/lib/auth";

const schema = z.object({ current: z.string().min(1).max(200), next: z.string().min(8, "New password must be at least 8 characters").max(200) });

export const POST = route({ limit: [5, 15 * 60_000] }, async (req, { user }) => {
  const b = await parseBody(req, schema);
  if (!verifyPassword(b.current, user.password_hash)) throw new HttpError(401, "Current password is incorrect.");
  if (!/[a-zA-Z]/.test(b.next) || !/[0-9]/.test(b.next)) throw new HttpError(400, "New password must contain a letter and a number.");
  const sid = await currentSessionId();
  db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hashPassword(b.next), user.id);
  db.prepare("DELETE FROM sessions WHERE user_id = ? AND id != ?").run(user.id, sid); // sign out other devices
  return json({ ok: true });
});
