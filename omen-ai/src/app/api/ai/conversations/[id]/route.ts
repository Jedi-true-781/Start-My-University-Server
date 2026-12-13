import { z } from "zod";
import { route, json, parseBody, HttpError, cleanText } from "@/lib/http";
import { db } from "@/lib/db";

function own(id: string, userId: string) {
  const c = db.prepare("SELECT * FROM conversations WHERE id = ? AND user_id = ?").get(id, userId);
  if (!c) throw new HttpError(404, "Conversation not found");
  return c;
}

export const GET = route<{ id: string }>({}, async (_req, { user, params }) => {
  const conversation = own(params.id, user.id);
  const messages = db
    .prepare("SELECT id, role, content, created_at FROM messages WHERE conversation_id = ? ORDER BY created_at ASC, rowid ASC")
    .all(params.id) as { id: string }[];
  const atts = db
    .prepare(
      `SELECT a.id, a.message_id, a.name, a.media_type, a.kind FROM attachments a
       JOIN messages m ON m.id = a.message_id WHERE m.conversation_id = ?`,
    )
    .all(params.id) as { message_id: string }[];
  return json({
    conversation,
    messages: messages.map((m) => ({ ...m, attachments: atts.filter((a) => a.message_id === m.id) })),
  });
});

export const PATCH = route<{ id: string }>({}, async (req, { user, params }) => {
  own(params.id, user.id);
  const b = await parseBody(req, z.object({ title: cleanText(100, 1) }));
  db.prepare("UPDATE conversations SET title = ? WHERE id = ?").run(b.title, params.id);
  return json({ ok: true });
});

export const DELETE = route<{ id: string }>({}, async (_req, { user, params }) => {
  own(params.id, user.id);
  db.prepare("DELETE FROM conversations WHERE id = ?").run(params.id);
  return json({ ok: true });
});
