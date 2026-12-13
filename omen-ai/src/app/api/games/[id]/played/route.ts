import { route, json, HttpError } from "@/lib/http";
import { db, now } from "@/lib/db";
import { friendIds } from "@/lib/social";
import { notify } from "@/lib/notifications";
import { getPrefs } from "@/lib/prefs";

/** Records a launch (called after the client successfully hands off to Steam / URL / companion). */
export const POST = route<{ id: string }>({ limit: [30, 60_000] }, async (_req, { user, params }) => {
  const g = db.prepare("SELECT title FROM games WHERE id = ? AND user_id = ?").get(params.id, user.id) as { title: string } | undefined;
  if (!g) throw new HttpError(404, "Game not found");
  db.prepare("UPDATE games SET last_played = ?, play_count = play_count + 1 WHERE id = ?").run(now(), params.id);
  if (getPrefs(user.id).privacy.showActivity) {
    for (const f of friendIds(user.id))
      notify(f, { type: "friend_activity", title: `${user.display_name} started playing ${g.title}`, link: `/app/u/${user.username}` });
  }
  return json({ ok: true });
});
