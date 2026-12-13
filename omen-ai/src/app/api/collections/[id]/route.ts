import { z } from "zod";
import { route, json, parseBody, cleanText, HttpError } from "@/lib/http";
import { db } from "@/lib/db";

function own(id: string, userId: string) {
  if (!db.prepare("SELECT 1 FROM collections WHERE id = ? AND user_id = ?").get(id, userId)) throw new HttpError(404, "Collection not found");
}

export const PATCH = route<{ id: string }>({}, async (req, { user, params }) => {
  own(params.id, user.id);
  const { name } = await parseBody(req, z.object({ name: cleanText(40, 1) }));
  db.prepare("UPDATE collections SET name = ? WHERE id = ?").run(name, params.id);
  return json({ ok: true });
});

export const DELETE = route<{ id: string }>({}, async (_req, { user, params }) => {
  own(params.id, user.id);
  db.prepare("DELETE FROM collections WHERE id = ?").run(params.id);
  return json({ ok: true });
});
