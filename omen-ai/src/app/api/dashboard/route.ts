import { route, json } from "@/lib/http";
import { db } from "@/lib/db";
import { listGames } from "@/lib/games";
import { serverJson, type ServerDbRow } from "@/lib/server-rows";
import { friendIds, toPublicUser, USER_COLS } from "@/lib/social";
import { publicDownload, type DownloadRow } from "@/lib/downloads";
import { CATALOG } from "@/lib/catalog";
import { getPrefs } from "@/lib/prefs";

export const GET = route({}, async (_req, { user }) => {
  const games = listGames(user.id);
  const recentGames = games
    .filter((g) => g.lastPlayed)
    .sort((a, b) => Number(b.lastPlayed) - Number(a.lastPlayed))
    .slice(0, 8);
  const favorites = games.filter((g) => g.favorite).slice(0, 8);
  const recentServers = (
    db.prepare("SELECT * FROM servers WHERE user_id = ? AND last_joined IS NOT NULL ORDER BY last_joined DESC LIMIT 6").all(user.id) as ServerDbRow[]
  ).map(serverJson);
  const fids = friendIds(user.id);
  const friends = fids.length
    ? (db.prepare(`SELECT ${USER_COLS} FROM users u WHERE u.id IN (${fids.map(() => "?").join(",")})`).all(...fids) as Parameters<typeof toPublicUser>[0][]).map(toPublicUser)
    : [];
  const downloads = (
    db.prepare("SELECT * FROM downloads WHERE user_id = ? AND status IN ('downloading','paused','queued') ORDER BY created_at DESC LIMIT 5").all(user.id) as DownloadRow[]
  ).map(publicDownload);

  // Recommendations: catalog games matching favourite genres / library genres that you don't own yet.
  const prefs = getPrefs(user.id);
  const owned = new Set(games.map((g) => String(g.title).toLowerCase()));
  const genreWeights = new Map<string, number>();
  for (const g of prefs.gaming.favoriteGenres) genreWeights.set(g, 3);
  for (const g of games) {
    const c = CATALOG.find((x) => x.slug === g.catalogSlug || x.title.toLowerCase() === String(g.title).toLowerCase());
    c?.genres.forEach((ge) => genreWeights.set(ge, (genreWeights.get(ge) || 0) + 1));
  }
  const recommended = CATALOG.filter((c) => !owned.has(c.title.toLowerCase()))
    .map((c) => ({ c, score: c.genres.reduce((n, ge) => n + (genreWeights.get(ge) || 0), 0) + (c.multiplayer ? 0.5 : 0) }))
    .sort((a, b) => b.score - a.score || a.c.title.localeCompare(b.c.title))
    .slice(0, 8)
    .map((x) => x.c);

  return json({
    recentGames,
    favorites,
    quickLaunch: (recentGames.length ? recentGames : favorites).slice(0, 4),
    recentServers,
    friendsOnline: friends.filter((f) => f.online),
    friendsTotal: friends.length,
    downloads,
    recommended,
    stats: { games: games.length, servers: (db.prepare("SELECT COUNT(*) c FROM servers WHERE user_id = ?").get(user.id) as { c: number }).c, friends: friends.length },
  });
});
