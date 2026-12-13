import { z } from "zod";
import { route, json, parseBody, HttpError } from "@/lib/http";
import { db } from "@/lib/db";

const schema = z.object({ gameId: z.string().uuid(), add: z.boolean() });

export const POST = route<{ id: string }>({}, async (req, { user, params }) => {
  const { gameId, add } = await parseBody(req, schema);
  const okC = db.prepare("SELECT 1 FROM collections WHERE id = ? AND user_id = ?").get(params.id, user.id);
  const okG = db.prepare("SELECT 1 FROM games WHERE id = ? AND user_id = ?").get(gameId, user.id);
  if (!okC || !okG) throw new HttpError(404, "Not found");
  if (add) db.prepare("INSERT OR IGNORE INTO collection_games (collection_id, game_id) VALUES (?, ?)").run(params.id, gameId);
  else db.prepare("DELETE FROM collection_games WHERE collection_id = ? AND game_id = ?").run(params.id, gameId);
  return json({ ok: true });
});
