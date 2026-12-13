import "server-only";
import { z } from "zod";
import { cleanText, safeUrl, HttpError } from "./http";
import { db } from "./db";

export const gameInput = z.object({
  title: cleanText(100, 1),
  description: cleanText(2000).default(""),
  category: cleanText(40).default("Other"),
  coverUrl: safeUrl.default(""),
  catalogSlug: z.string().max(80).nullable().optional(),
  installStatus: z.enum(["installed", "not_installed", "update_available"]).default("not_installed"),
  launchType: z.enum(["none", "steam", "url", "companion"]).default("none"),
  launchTarget: z.string().trim().max(1000).default(""),
  launchArgs: z.string().trim().max(500).default(""),
  favorite: z.boolean().default(false),
});

export type GameInput = z.infer<typeof gameInput>;

/** Validates the launch target for the chosen launch method. */
export function checkLaunch(g: { launchType: string; launchTarget: string }) {
  const t = g.launchTarget;
  if (g.launchType === "steam" && !/^\d{1,10}$/.test(t)) throw new HttpError(400, "Steam launch needs a numeric Steam App ID.");
  if (g.launchType === "url") {
    let u: URL;
    try {
      u = new URL(t);
    } catch {
      throw new HttpError(400, "Launch URL is not valid.");
    }
    if (/^(javascript|data|vbscript|file):$/i.test(u.protocol)) throw new HttpError(400, "That URL scheme is not allowed.");
  }
  if (g.launchType === "companion" && !t) throw new HttpError(400, "Enter the path to the game's executable.");
}

export function gameToJson(r: Record<string, unknown>, collectionIds: string[] = []) {
  return {
    id: r.id,
    title: r.title,
    description: r.description,
    category: r.category,
    coverUrl: r.cover_url,
    catalogSlug: r.catalog_slug,
    installStatus: r.install_status,
    launchType: r.launch_type,
    launchTarget: r.launch_target,
    launchArgs: r.launch_args,
    favorite: Boolean(r.favorite),
    lastPlayed: r.last_played,
    playCount: r.play_count,
    createdAt: r.created_at,
    collectionIds,
  };
}

export function listGames(userId: string) {
  const rows = db.prepare("SELECT * FROM games WHERE user_id = ? ORDER BY title COLLATE NOCASE").all(userId) as Record<string, unknown>[];
  const links = db
    .prepare("SELECT cg.* FROM collection_games cg JOIN collections c ON c.id = cg.collection_id WHERE c.user_id = ?")
    .all(userId) as { collection_id: string; game_id: string }[];
  return rows.map((r) => gameToJson(r, links.filter((l) => l.game_id === r.id).map((l) => l.collection_id)));
}
