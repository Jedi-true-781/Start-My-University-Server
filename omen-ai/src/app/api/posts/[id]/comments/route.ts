import { z } from "zod";
import { route, json, parseBody, cleanText, HttpError } from "@/lib/http";
import { db, newId, now } from "@/lib/db";
import { toPublicUser, USER_COLS, isBlocked } from "@/lib/social";
import { notify } from "@/lib/notifications";

type Row = { id: string; content: string; created_at: number; user_id: string; hidden: number; author_id: string } & Parameters<typeof toPublicUser>[0];

function list(postId: string, viewerId: string, admin: boolean) {
  return (
    db
      .prepare(
        `SELECT c.id, c.content, c.created_at, c.user_id, c.hidden, ${USER_COLS.replace("u.id,", "u.id AS author_id,")}
         FROM comments c JOIN users u ON u.id = c.user_id
         WHERE c.post_id = ? ${admin ? "" : "AND c.hidden = 0"} AND u.banned = 0 ORDER BY c.created_at ASC LIMIT 200`,
      )
      .all(postId) as Row[]
  )
    .filter((r) => r.user_id === viewerId || !isBlocked(viewerId, r.user_id))
    .map((r) => ({
      id: r.id,
      content: r.content,
      createdAt: r.created_at,
      hidden: Boolean(r.hidden),
      mine: r.user_id === viewerId,
      author: toPublicUser({ ...r, id: r.author_id }),
    }));
}

export const GET = route<{ id: string }>({}, async (_req, { user, params }) =>
  json({ comments: list(params.id, user.id, user.role === "admin") }),
);

export const POST = route<{ id: string }>({ limit: [20, 60_000] }, async (req, { user, params }) => {
  const { content } = await parseBody(req, z.object({ content: cleanText(1000, 1) }));
  const p = db.prepare("SELECT user_id, content FROM posts WHERE id = ? AND hidden = 0").get(params.id) as
    | { user_id: string; content: string }
    | undefined;
  if (!p) throw new HttpError(404, "Post not found");
  if (isBlocked(user.id, p.user_id)) throw new HttpError(403, "You can't comment on this post.");
  db.prepare("INSERT INTO comments (id, post_id, user_id, content, created_at) VALUES (?, ?, ?, ?, ?)").run(newId(), params.id, user.id, content, now());
  if (p.user_id !== user.id)
    notify(p.user_id, { type: "community", title: `${user.display_name} commented on your post`, body: content.slice(0, 120), link: "/app/community" });
  return json({ comments: list(params.id, user.id, user.role === "admin") }, { status: 201 });
});
