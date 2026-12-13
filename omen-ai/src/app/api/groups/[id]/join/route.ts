import { route, json, HttpError } from "@/lib/http";
import { db, now } from "@/lib/db";

export const POST = route<{ id: string }>({ limit: [30, 60_000] }, async (_req, { user, params }) => {
  if (!db.prepare("SELECT 1 FROM groups WHERE id = ?").get(params.id)) throw new HttpError(404, "Group not found");
  db.prepare("INSERT OR IGNORE INTO group_members (group_id, user_id, joined_at) VALUES (?, ?, ?)").run(params.id, user.id, now());
  return json({ joined: true });
});

export const DELETE = route<{ id: string }>({}, async (_req, { user, params }) => {
  const g = db.prepare("SELECT owner_id FROM groups WHERE id = ?").get(params.id) as { owner_id: string } | undefined;
  if (!g) throw new HttpError(404, "Group not found");
  if (g.owner_id === user.id) throw new HttpError(400, "Owners can't leave their own group — delete it instead.");
  db.prepare("DELETE FROM group_members WHERE group_id = ? AND user_id = ?").run(params.id, user.id);
  return json({ joined: false });
});
