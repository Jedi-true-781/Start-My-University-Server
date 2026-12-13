import { z } from "zod";
import { route, json, parseBody, HttpError } from "@/lib/http";
import { db, newId, now } from "@/lib/db";
import { notify } from "@/lib/notifications";
import { emitTo } from "@/lib/events";

const schema = z.object({ action: z.enum(["accept", "decline", "cancel", "remove", "block", "unblock"]) });

/** :id is a friendship id, or (for "block") a user id. */
export const PATCH = route<{ id: string }>({ limit: [30, 60_000] }, async (req, { user, params }) => {
  const { action } = await parseBody(req, schema);
  if (action === "block") {
    const targetId = params.id;
    let f = db.prepare("SELECT * FROM friendships WHERE id = ?").get(params.id) as { id: string; requester_id: string; addressee_id: string } | undefined;
    const other = f ? (f.requester_id === user.id ? f.addressee_id : f.requester_id) : targetId;
    if (f && f.requester_id !== user.id && f.addressee_id !== user.id) throw new HttpError(404, "Not found");
    if (!db.prepare("SELECT 1 FROM users WHERE id = ?").get(other) || other === user.id) throw new HttpError(404, "User not found");
    db.prepare("DELETE FROM friendships WHERE (requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?)").run(user.id, other, other, user.id);
    db.prepare("INSERT INTO friendships (id, requester_id, addressee_id, status, created_at) VALUES (?, ?, ?, 'blocked', ?)").run(newId(), user.id, other, now());
    f = undefined;
    return json({ ok: true });
  }
  const f = db.prepare("SELECT * FROM friendships WHERE id = ? AND (requester_id = ? OR addressee_id = ?)").get(params.id, user.id, user.id) as
    | { id: string; requester_id: string; addressee_id: string; status: string }
    | undefined;
  if (!f) throw new HttpError(404, "Friend request not found");
  const other = f.requester_id === user.id ? f.addressee_id : f.requester_id;
  switch (action) {
    case "accept":
      if (f.status !== "pending" || f.addressee_id !== user.id) throw new HttpError(400, "Nothing to accept");
      db.prepare("UPDATE friendships SET status = 'accepted' WHERE id = ?").run(f.id);
      notify(other, { type: "friend_request", title: `${user.display_name} accepted your friend request`, link: `/app/u/${user.username}` });
      break;
    case "decline":
    case "cancel":
    case "remove":
      if (f.status === "blocked") throw new HttpError(400, "Use unblock");
      db.prepare("DELETE FROM friendships WHERE id = ?").run(f.id);
      break;
    case "unblock":
      if (f.status !== "blocked" || f.requester_id !== user.id) throw new HttpError(400, "Not blocked");
      db.prepare("DELETE FROM friendships WHERE id = ?").run(f.id);
      break;
  }
  emitTo(other, { type: "friends", payload: {} });
  return json({ ok: true });
});
