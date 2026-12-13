import { z } from "zod";
import { route, json, parseBody, cleanText, HttpError } from "@/lib/http";
import { db, newId, now } from "@/lib/db";
import { listPosts } from "@/lib/community";
import { bus } from "@/lib/events";

export const GET = route({}, async (req, { user }) => {
  const sp = req.nextUrl.searchParams;
  const before = Number(sp.get("before")) || undefined;
  const posts = listPosts(user.id, user.role === "admin", {
    groupId: sp.get("groupId") || undefined,
    authorId: sp.get("authorId") || undefined,
    before,
  });
  return json({ posts });
});

const schema = z.object({
  content: cleanText(2000, 1),
  gameTag: cleanText(60).default(""),
  groupId: z.string().uuid().nullable().optional(),
});

export const POST = route({ limit: [10, 60_000] }, async (req, { user }) => {
  const b = await parseBody(req, schema);
  if (b.groupId && !db.prepare("SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?").get(b.groupId, user.id))
    throw new HttpError(403, "Join the group to post in it.");
  const id = newId();
  db.prepare("INSERT INTO posts (id, user_id, group_id, content, game_tag, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(
    id,
    user.id,
    b.groupId ?? null,
    b.content,
    b.gameTag,
    now(),
  );
  bus.emit("community", { postId: id });
  return json({ post: listPosts(user.id, user.role === "admin", { postId: id })[0] }, { status: 201 });
});
