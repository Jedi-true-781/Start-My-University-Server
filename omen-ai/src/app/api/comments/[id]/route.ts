import { route, json, HttpError } from "@/lib/http";
import { db } from "@/lib/db";

export const DELETE = route<{ id: string }>({}, async (_req, { user, params }) => {
  const c = db.prepare("SELECT user_id FROM comments WHERE id = ?").get(params.id) as { user_id: string } | undefined;
  if (!c) throw new HttpError(404, "Comment not found");
  if (c.user_id !== user.id && user.role !== "admin") throw new HttpError(403, "Not allowed");
  db.prepare("DELETE FROM comments WHERE id = ?").run(params.id);
  return json({ ok: true });
});
