import { route, json, parseBody } from "@/lib/http";
import { db, newId, now } from "@/lib/db";
import { checkLaunch, gameInput, gameToJson, listGames } from "@/lib/games";

export const GET = route({}, async (_req, { user }) => json({ games: listGames(user.id) }));

export const POST = route({ limit: [60, 60_000] }, async (req, { user }) => {
  const g = await parseBody(req, gameInput);
  checkLaunch(g);
  const count = db.prepare("SELECT COUNT(*) c FROM games WHERE user_id = ?").get(user.id) as { c: number };
  if (count.c >= 2000) return json({ error: "Library limit reached (2000 games)." }, { status: 400 });
  const id = newId();
  db.prepare(
    `INSERT INTO games (id, user_id, title, description, category, cover_url, catalog_slug, install_status, launch_type, launch_target, launch_args, favorite, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, user.id, g.title, g.description, g.category, g.coverUrl, g.catalogSlug ?? null, g.installStatus, g.launchType, g.launchTarget, g.launchArgs, g.favorite ? 1 : 0, now());
  return json({ game: gameToJson(db.prepare("SELECT * FROM games WHERE id = ?").get(id) as Record<string, unknown>) }, { status: 201 });
});
