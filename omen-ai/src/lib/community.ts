import "server-only";
import { db } from "./db";
import { toPublicUser, USER_COLS, isBlocked } from "./social";

type PostRow = {
  id: string;
  user_id: string;
  group_id: string | null;
  content: string;
  game_tag: string;
  hidden: number;
  created_at: number;
  likes: number;
  comments: number;
  liked: number;
  group_name: string | null;
  group_slug: string | null;
} & Parameters<typeof toPublicUser>[0];

export function listPosts(viewerId: string, isAdmin: boolean, opts: { groupId?: string; authorId?: string; before?: number; postId?: string }) {
  const where: string[] = [];
  const args: unknown[] = [viewerId];
  if (!isAdmin) where.push("p.hidden = 0");
  if (opts.groupId) {
    where.push("p.group_id = ?");
    args.push(opts.groupId);
  }
  if (opts.authorId) {
    where.push("p.user_id = ?");
    args.push(opts.authorId);
  }
  if (opts.before) {
    where.push("p.created_at < ?");
    args.push(opts.before);
  }
  if (opts.postId) {
    where.push("p.id = ?");
    args.push(opts.postId);
  }
  where.push("u.banned = 0");
  const rows = db
    .prepare(
      `SELECT p.*, ${USER_COLS.replace("u.id,", "u.id AS author_id,")},
        (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS likes,
        (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id AND c.hidden = 0) AS comments,
        EXISTS(SELECT 1 FROM likes l WHERE l.post_id = p.id AND l.user_id = ?) AS liked,
        g.name AS group_name, g.slug AS group_slug
       FROM posts p JOIN users u ON u.id = p.user_id LEFT JOIN groups g ON g.id = p.group_id
       ${where.length ? "WHERE " + where.join(" AND ") : ""}
       ORDER BY p.created_at DESC LIMIT 30`,
    )
    .all(...args) as (PostRow & { author_id: string })[];
  return rows
    .filter((r) => r.user_id === viewerId || !isBlocked(viewerId, r.user_id))
    .map((r) => ({
      id: r.id,
      content: r.content,
      gameTag: r.game_tag,
      hidden: Boolean(r.hidden),
      createdAt: r.created_at,
      likes: r.likes,
      comments: r.comments,
      liked: Boolean(r.liked),
      group: r.group_id ? { id: r.group_id, name: r.group_name, slug: r.group_slug } : null,
      author: toPublicUser({ ...r, id: r.author_id }),
      mine: r.user_id === viewerId,
    }));
}
