import { route, json, HttpError } from "@/lib/http";
import { db } from "@/lib/db";
import { notify } from "@/lib/notifications";

function post(id: string) {
  const p = db.prepare("SELECT id, user_id, content FROM posts WHERE id = ? AND hidden = 0").get(id) as
    | { id: string; user_id: string; content: string }
    | undefined;
  if (!p) throw new HttpError(404, "Post not found");
  return p;
}
const count = (id: string) => (db.prepare("SELECT COUNT(*) c FROM likes WHERE post_id = ?").get(id) as { c: number }).c;

export const POST = route<{ id: string }>({ limit: [60, 60_000] }, async (_req, { user, params }) => {
  const p = post(params.id);
  const r = db.prepare("INSERT OR IGNORE INTO likes (post_id, user_id) VALUES (?, ?)").run(p.id, user.id);
  if (r.changes && p.user_id !== user.id)
    notify(p.user_id, { type: "community", title: `${user.display_name} liked your post`, body: p.content.slice(0, 100), link: "/app/community" });
  return json({ liked: true, likes: count(p.id) });
});

export const DELETE = route<{ id: string }>({}, async (_req, { user, params }) => {
  const p = post(params.id);
  db.prepare("DELETE FROM likes WHERE post_id = ? AND user_id = ?").run(p.id, user.id);
  return json({ liked: false, likes: count(p.id) });
});
