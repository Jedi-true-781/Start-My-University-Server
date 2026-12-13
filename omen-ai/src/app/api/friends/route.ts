import { z } from "zod";
import { route, json, parseBody, HttpError } from "@/lib/http";
import { db, newId, now } from "@/lib/db";
import { toPublicUser, USER_COLS } from "@/lib/social";
import { notify } from "@/lib/notifications";
import { getPrefs } from "@/lib/prefs";
import { emitTo } from "@/lib/events";

type Row = { fid: string; requester_id: string; fstatus: string; f_created: number } & Parameters<typeof toPublicUser>[0];

export const GET = route({}, async (_req, { user }) => {
  const rows = db
    .prepare(
      `SELECT f.id AS fid, f.requester_id, f.status AS fstatus, f.created_at AS f_created, ${USER_COLS}
       FROM friendships f JOIN users u ON u.id = CASE WHEN f.requester_id = ? THEN f.addressee_id ELSE f.requester_id END
       WHERE (f.requester_id = ? OR f.addressee_id = ?) AND u.banned = 0`,
    )
    .all(user.id, user.id, user.id) as Row[];
  const map = (r: Row) => ({ friendshipId: r.fid, since: r.f_created, user: toPublicUser(r) });
  return json({
    friends: rows.filter((r) => r.fstatus === "accepted").map(map).sort((a, b) => Number(b.user.online) - Number(a.user.online)),
    incoming: rows.filter((r) => r.fstatus === "pending" && r.requester_id !== user.id).map(map),
    outgoing: rows.filter((r) => r.fstatus === "pending" && r.requester_id === user.id).map(map),
    blocked: rows.filter((r) => r.fstatus === "blocked" && r.requester_id === user.id).map(map),
  });
});

export const POST = route({ limit: [20, 60_000] }, async (req, { user }) => {
  const { username } = await parseBody(req, z.object({ username: z.string().trim().min(1).max(40) }));
  const target = db.prepare("SELECT id FROM users WHERE username = ? AND banned = 0").get(username.replace(/^@/, "")) as { id: string } | undefined;
  if (!target) throw new HttpError(404, "No user with that username.");
  if (target.id === user.id) throw new HttpError(400, "You can't add yourself.");
  const existing = db
    .prepare("SELECT * FROM friendships WHERE (requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?)")
    .get(user.id, target.id, target.id, user.id) as { id: string; requester_id: string; status: string } | undefined;
  if (existing?.status === "accepted") throw new HttpError(409, "You're already friends.");
  if (existing?.status === "blocked") throw new HttpError(403, "You can't send a request to this user.");
  if (existing?.status === "pending") {
    if (existing.requester_id === user.id) throw new HttpError(409, "Request already sent.");
    // they already asked us → accept
    db.prepare("UPDATE friendships SET status = 'accepted' WHERE id = ?").run(existing.id);
    notify(target.id, { type: "friend_request", title: `${user.display_name} accepted your friend request`, link: `/app/u/${user.username}` });
    emitTo(target.id, { type: "friends", payload: {} });
    return json({ status: "accepted" });
  }
  if (!getPrefs(target.id).privacy.allowFriendRequests) throw new HttpError(403, "This user isn't accepting friend requests.");
  db.prepare("INSERT INTO friendships (id, requester_id, addressee_id, status, created_at) VALUES (?, ?, ?, 'pending', ?)").run(newId(), user.id, target.id, now());
  notify(target.id, { type: "friend_request", title: `${user.display_name} sent you a friend request`, link: "/app/friends" });
  emitTo(target.id, { type: "friends", payload: {} });
  return json({ status: "pending" }, { status: 201 });
});
