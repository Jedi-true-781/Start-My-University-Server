import { route, json, HttpError } from "@/lib/http";
import { db } from "@/lib/db";

export const DELETE = route<{ id: string }>({}, async (_req, { user, params }) => {
  const l = db.prepare("SELECT user_id FROM lobbies WHERE id = ?").get(params.id) as { user_id: string } | undefined;
  if (!l) throw new HttpError(404, "Lobby not found");
  if (l.user_id !== user.id && user.role !== "admin") throw new HttpError(403, "Only the host can close this lobby.");
  db.prepare("DELETE FROM lobbies WHERE id = ?").run(params.id);
  return json({ ok: true });
});
