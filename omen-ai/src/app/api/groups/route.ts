import { z } from "zod";
import { route, json, parseBody, cleanText, HttpError } from "@/lib/http";
import { db, newId, now } from "@/lib/db";

export const GET = route({}, async (_req, { user }) => {
  const groups = db
    .prepare(
      `SELECT g.id, g.name, g.slug, g.description, g.game, g.created_at, g.owner_id = ? AS owned,
        (SELECT COUNT(*) FROM group_members m WHERE m.group_id = g.id) AS members,
        EXISTS(SELECT 1 FROM group_members m WHERE m.group_id = g.id AND m.user_id = ?) AS joined
       FROM groups g ORDER BY members DESC, g.created_at DESC LIMIT 200`,
    )
    .all(user.id, user.id) as Record<string, unknown>[];
  return json({ groups: groups.map((g) => ({ ...g, joined: Boolean(g.joined), owned: Boolean(g.owned) })) });
});

const schema = z.object({ name: cleanText(50, 3), description: cleanText(500).default(""), game: cleanText(60).default("") });

export const POST = route({ limit: [5, 60_000] }, async (req, { user }) => {
  const b = await parseBody(req, schema);
  const slug = b.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "group";
  if (db.prepare("SELECT 1 FROM groups WHERE slug = ?").get(slug)) throw new HttpError(409, "A group with that name already exists.");
  const id = newId();
  db.transaction(() => {
    db.prepare("INSERT INTO groups (id, name, slug, description, game, owner_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").run(id, b.name, slug, b.description, b.game, user.id, now());
    db.prepare("INSERT INTO group_members (group_id, user_id, role, joined_at) VALUES (?, ?, 'owner', ?)").run(id, user.id, now());
  })();
  return json({ group: { id, slug, name: b.name } }, { status: 201 });
});
