import "server-only";
import { db, newId, now } from "./db";
import { emitTo } from "./events";
import { getPrefs } from "./prefs";

export type NotificationType = "friend_request" | "friend_activity" | "server" | "game_update" | "download" | "community" | "ai" | "system";

const PREF_KEY: Record<NotificationType, string> = {
  friend_request: "friendRequests",
  friend_activity: "friendActivity",
  server: "serverStatus",
  game_update: "gameUpdates",
  download: "downloads",
  community: "community",
  ai: "ai",
  system: "system",
};

export function notify(userId: string, n: { type: NotificationType; title: string; body?: string; link?: string }) {
  const prefs = getPrefs(userId);
  const key = PREF_KEY[n.type];
  if (key !== "system" && prefs.notifications[key as keyof typeof prefs.notifications] === false) return null;
  const row = {
    id: newId(),
    user_id: userId,
    type: n.type,
    title: n.title.slice(0, 200),
    body: (n.body || "").slice(0, 500),
    link: n.link || "",
    read: 0,
    created_at: now(),
  };
  db.prepare(
    "INSERT INTO notifications (id, user_id, type, title, body, link, read, created_at) VALUES (@id, @user_id, @type, @title, @body, @link, @read, @created_at)",
  ).run(row);
  // keep the table bounded per user
  db.prepare(
    "DELETE FROM notifications WHERE user_id = ? AND id NOT IN (SELECT id FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 200)",
  ).run(userId, userId);
  emitTo(userId, { type: "notification", payload: row });
  return row;
}
