import { z } from "zod";
import { route, parseBody, json, HttpError, cleanText } from "@/lib/http";
import { db } from "@/lib/db";
import { toSessionUser, type UserRow } from "@/lib/auth";
import { emitTo } from "@/lib/events";
import { friendIds } from "@/lib/social";

const schema = z.object({
  displayName: cleanText(32, 1).optional(),
  username: z.string().trim().min(3).max(20).regex(/^[a-zA-Z0-9_]+$/, "letters, numbers and underscores only").optional(),
  bio: cleanText(300).optional(),
  status: z.enum(["online", "away", "dnd", "invisible"]).optional(),
});

export const PATCH = route({ limit: [20, 60_000] }, async (req, { user }) => {
  const b = await parseBody(req, schema);
  if (b.username && b.username.toLowerCase() !== user.username.toLowerCase()) {
    const taken = db.prepare("SELECT 1 FROM users WHERE username = ? AND id != ?").get(b.username, user.id);
    if (taken) throw new HttpError(409, "That username is taken.");
  }
  db.prepare(
    `UPDATE users SET display_name = COALESCE(?, display_name), username = COALESCE(?, username),
     bio = COALESCE(?, bio), status = COALESCE(?, status) WHERE id = ?`,
  ).run(b.displayName ?? null, b.username ?? null, b.bio ?? null, b.status ?? null, user.id);
  const fresh = db.prepare("SELECT * FROM users WHERE id = ?").get(user.id) as UserRow;
  if (b.status) {
    for (const f of friendIds(user.id))
      emitTo(f, { type: "presence", payload: { userId: user.id, online: b.status !== "invisible", status: b.status === "invisible" ? "offline" : b.status } });
  }
  return json({ user: toSessionUser(fresh) });
});
