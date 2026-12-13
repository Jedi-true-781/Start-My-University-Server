import { z } from "zod";
import { route, json, parseBody, cleanText } from "@/lib/http";
import { db, newId, now } from "@/lib/db";

export const GET = route({}, async (_req, { user }) =>
  json({ collections: db.prepare("SELECT id, name, created_at FROM collections WHERE user_id = ? ORDER BY name COLLATE NOCASE").all(user.id) }),
);

export const POST = route({ limit: [30, 60_000] }, async (req, { user }) => {
  const { name } = await parseBody(req, z.object({ name: cleanText(40, 1) }));
  const id = newId();
  db.prepare("INSERT INTO collections (id, user_id, name, created_at) VALUES (?, ?, ?, ?)").run(id, user.id, name, now());
  return json({ collection: { id, name } }, { status: 201 });
});
