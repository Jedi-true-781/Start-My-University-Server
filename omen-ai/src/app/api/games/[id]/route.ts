import { route, json, parseBody, HttpError } from "@/lib/http";
import { db } from "@/lib/db";
import { checkLaunch, gameInput, gameToJson } from "@/lib/games";

function own(id: string, userId: string) {
  const g = db.prepare("SELECT * FROM games WHERE id = ? AND user_id = ?").get(id, userId) as Record<string, unknown> | undefined;
  if (!g) throw new HttpError(404, "Game not found");
  return g;
}

export const PATCH = route<{ id: string }>({ limit: [120, 60_000] }, async (req, { user, params }) => {
  const cur = own(params.id, user.id);
  const patch = await parseBody(req, gameInput.partial());
  const merged = {
    title: patch.title ?? (cur.title as string),
    description: patch.description ?? (cur.description as string),
    category: patch.category ?? (cur.category as string),
    coverUrl: patch.coverUrl ?? (cur.cover_url as string),
    installStatus: patch.installStatus ?? (cur.install_status as string),
    launchType: patch.launchType ?? (cur.launch_type as string),
    launchTarget: patch.launchTarget ?? (cur.launch_target as string),
    launchArgs: patch.launchArgs ?? (cur.launch_args as string),
    favorite: patch.favorite ?? Boolean(cur.favorite),
  };
  checkLaunch(merged);
  db.prepare(
    `UPDATE games SET title=?, description=?, category=?, cover_url=?, install_status=?, launch_type=?, launch_target=?, launch_args=?, favorite=? WHERE id=?`,
  ).run(merged.title, merged.description, merged.category, merged.coverUrl, merged.installStatus, merged.launchType, merged.launchTarget, merged.launchArgs, merged.favorite ? 1 : 0, params.id);
  return json({ game: gameToJson(own(params.id, user.id)) });
});

export const DELETE = route<{ id: string }>({}, async (_req, { user, params }) => {
  own(params.id, user.id);
  db.prepare("DELETE FROM games WHERE id = ?").run(params.id);
  return json({ ok: true });
});
