import { route, json, HttpError } from "@/lib/http";
import { db, now } from "@/lib/db";
import { notify } from "@/lib/notifications";

export const POST = route<{ id: string }>({ limit: [30, 60_000] }, async (_req, { user, params }) => {
  const l = db.prepare("SELECT * FROM lobbies WHERE id = ? AND expires_at > ?").get(params.id, now()) as
    | { id: string; user_id: string; slots: number; title: string; server_address: string }
    | undefined;
  if (!l) throw new HttpError(404, "Lobby not found or expired");
  const count = (db.prepare("SELECT COUNT(*) c FROM lobby_members WHERE lobby_id = ?").get(l.id) as { c: number }).c;
  if (count >= l.slots) throw new HttpError(409, "This lobby is full.");
  const r = db.prepare("INSERT OR IGNORE INTO lobby_members (lobby_id, user_id, joined_at) VALUES (?, ?, ?)").run(l.id, user.id, now());
  if (r.changes && l.user_id !== user.id)
    notify(l.user_id, { type: "friend_activity", title: `${user.display_name} joined your lobby`, body: l.title, link: "/app/multiplayer" });
  return json({ joined: true, serverAddress: l.server_address });
});

export const DELETE = route<{ id: string }>({}, async (_req, { user, params }) => {
  db.prepare("DELETE FROM lobby_members WHERE lobby_id = ? AND user_id = ?").run(params.id, user.id);
  return json({ joined: false });
});
