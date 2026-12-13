import { route, json, HttpError } from "@/lib/http";
import { db } from "@/lib/db";
import { canViewProfile, toPublicUser, USER_COLS, areFriends } from "@/lib/social";
import { getPrefs } from "@/lib/prefs";
import { listPosts } from "@/lib/community";

export const GET = route<{ username: string }>({}, async (_req, { user, params }) => {
  const row = db.prepare(`SELECT ${USER_COLS}, u.bio, u.created_at, u.banned FROM users u WHERE u.username = ?`).get(params.username) as
    | (Parameters<typeof toPublicUser>[0] & { bio: string; created_at: number; banned: number })
    | undefined;
  if (!row || (row.banned && user.role !== "admin")) throw new HttpError(404, "User not found");
  const base = toPublicUser(row);
  const friendship = db
    .prepare("SELECT id, requester_id, status FROM friendships WHERE (requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?)")
    .get(user.id, row.id, row.id, user.id) as { id: string; requester_id: string; status: string } | undefined;
  const relation = !friendship
    ? "none"
    : friendship.status === "accepted"
      ? "friends"
      : friendship.status === "blocked"
        ? friendship.requester_id === user.id ? "blocked" : "none"
        : friendship.requester_id === user.id ? "outgoing" : "incoming";
  if (!canViewProfile(row.id, user.id, user.role === "admin")) {
    return json({ profile: { ...base, bio: "", createdAt: row.created_at, private: true }, relation, friendshipId: friendship?.id ?? null });
  }
  const prefs = getPrefs(row.id);
  const showActivity = prefs.privacy.showActivity || row.id === user.id;
  const games = showActivity
    ? (db.prepare("SELECT title, cover_url, last_played, favorite, catalog_slug FROM games WHERE user_id = ? ORDER BY last_played DESC").all(row.id) as {
        title: string; cover_url: string; last_played: number | null; favorite: number; catalog_slug: string | null;
      }[])
    : [];
  const friendCount = (db.prepare("SELECT COUNT(*) c FROM friendships WHERE status = 'accepted' AND (requester_id = ? OR addressee_id = ?)").get(row.id, row.id) as { c: number }).c;
  return json({
    profile: {
      ...base,
      bio: row.bio,
      createdAt: row.created_at,
      private: false,
      friendCount,
      isFriend: areFriends(user.id, row.id),
      recentlyPlayed: games.filter((g) => g.last_played).slice(0, 6).map((g) => ({ title: g.title, coverUrl: g.cover_url, lastPlayed: g.last_played, catalogSlug: g.catalog_slug })),
      favoriteGames: games.filter((g) => g.favorite).slice(0, 8).map((g) => ({ title: g.title, coverUrl: g.cover_url, catalogSlug: g.catalog_slug })),
      activityHidden: !showActivity,
    },
    posts: listPosts(user.id, user.role === "admin", { authorId: row.id }),
    relation,
    friendshipId: friendship?.id ?? null,
  });
});
