import { z } from "zod";
import { route, json, parseBody, cleanText, HttpError } from "@/lib/http";
import { db, newId, now } from "@/lib/db";
import { notify } from "@/lib/notifications";

const schema = z.object({
  targetType: z.enum(["post", "comment", "user", "group"]),
  targetId: z.string().uuid(),
  reason: cleanText(500, 3),
});

const TABLE = { post: "posts", comment: "comments", user: "users", group: "groups" } as const;

export const POST = route({ limit: [10, 60 * 60_000] }, async (req, { user }) => {
  const b = await parseBody(req, schema);
  if (!db.prepare(`SELECT 1 FROM ${TABLE[b.targetType]} WHERE id = ?`).get(b.targetId)) throw new HttpError(404, "Reported item not found");
  const dupe = db.prepare("SELECT 1 FROM reports WHERE reporter_id = ? AND target_id = ? AND status = 'open'").get(user.id, b.targetId);
  if (dupe) return json({ ok: true, duplicate: true });
  db.prepare("INSERT INTO reports (id, reporter_id, target_type, target_id, reason, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(newId(), user.id, b.targetType, b.targetId, b.reason, now());
  const admins = db.prepare("SELECT id FROM users WHERE role = 'admin'").all() as { id: string }[];
  for (const a of admins) notify(a.id, { type: "system", title: "New moderation report", body: `${b.targetType}: ${b.reason.slice(0, 100)}`, link: "/app/moderation" });
  return json({ ok: true }, { status: 201 });
});
