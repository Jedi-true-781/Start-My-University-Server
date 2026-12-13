import { z } from "zod";
import { route, json, parseBody } from "@/lib/http";
import { db } from "@/lib/db";

export const GET = route({}, async (_req, { user }) => {
  const items = db.prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 100").all(user.id);
  const unread = (db.prepare("SELECT COUNT(*) c FROM notifications WHERE user_id = ? AND read = 0").get(user.id) as { c: number }).c;
  return json({ notifications: items, unread });
});

const schema = z.object({ ids: z.array(z.string().uuid()).max(200).optional(), all: z.boolean().optional() });

export const POST = route({}, async (req, { user }) => {
  const b = await parseBody(req, schema);
  if (b.all) db.prepare("UPDATE notifications SET read = 1 WHERE user_id = ?").run(user.id);
  else if (b.ids?.length)
    db.prepare(`UPDATE notifications SET read = 1 WHERE user_id = ? AND id IN (${b.ids.map(() => "?").join(",")})`).run(user.id, ...b.ids);
  return json({ ok: true });
});

export const DELETE = route({}, async (_req, { user }) => {
  db.prepare("DELETE FROM notifications WHERE user_id = ?").run(user.id);
  return json({ ok: true });
});
