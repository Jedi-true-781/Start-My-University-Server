import { z } from "zod";
import fs from "node:fs";
import path from "node:path";
import { route, parseBody, json, HttpError } from "@/lib/http";
import { DATA_DIR, db } from "@/lib/db";
import { destroySession, verifyPassword } from "@/lib/auth";

const schema = z.object({ password: z.string().min(1).max(200), confirm: z.literal("DELETE") });

export const DELETE = route({ limit: [5, 15 * 60_000] }, async (req, { user }) => {
  const b = await parseBody(req, schema);
  if (!verifyPassword(b.password, user.password_hash)) throw new HttpError(401, "Password is incorrect.");
  db.prepare("DELETE FROM users WHERE id = ?").run(user.id); // cascades to all user data
  fs.rm(path.join(DATA_DIR, "downloads", user.id), { recursive: true, force: true }, () => {});
  await destroySession();
  return json({ ok: true });
});
