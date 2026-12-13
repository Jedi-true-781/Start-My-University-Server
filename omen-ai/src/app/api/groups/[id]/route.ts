import { route, json, HttpError } from "@/lib/http";
import { db } from "@/lib/db";

export const DELETE = route<{ id: string }>({}, async (_req, { user, params }) => {
  const g = db.prepare("SELECT owner_id FROM groups WHERE id = ?").get(params.id) as { owner_id: string } | undefined;
  if (!g) throw new HttpError(404, "Group not found");
  if (g.owner_id !== user.id && user.role !== "admin") throw new HttpError(403, "Only the owner can delete this group.");
  db.prepare("DELETE FROM groups WHERE id = ?").run(params.id);
  return json({ ok: true });
});
