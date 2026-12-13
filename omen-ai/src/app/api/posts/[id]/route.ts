import { route, json, HttpError } from "@/lib/http";
import { db } from "@/lib/db";

export const DELETE = route<{ id: string }>({}, async (_req, { user, params }) => {
  const p = db.prepare("SELECT user_id FROM posts WHERE id = ?").get(params.id) as { user_id: string } | undefined;
  if (!p) throw new HttpError(404, "Post not found");
  if (p.user_id !== user.id && user.role !== "admin") throw new HttpError(403, "You can only delete your own posts.");
  db.prepare("DELETE FROM posts WHERE id = ?").run(params.id);
  return json({ ok: true });
});
