import "server-only";
import { db } from "./db";
import { avatarUrl } from "./auth";
import { isConnected } from "./events";
import { getPrefs } from "./prefs";

export type PublicUser = {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  online: boolean;
  status: string;
  role: string;
};

type Row = {
  id: string;
  username: string;
  display_name: string;
  avatar_type: string | null;
  avatar_version: number;
  status: string;
  role: string;
};

export function presenceOf(u: { id: string; status: string }) {
  const prefs = getPrefs(u.id);
  const online = isConnected(u.id) && u.status !== "invisible" && prefs.privacy.showOnlineStatus;
  return { online, status: online ? u.status : "offline" };
}

export function toPublicUser(u: Row): PublicUser {
  return {
    id: u.id,
    username: u.username,
    displayName: u.display_name,
    avatarUrl: avatarUrl(u),
    role: u.role,
    ...presenceOf(u),
  };
}

export const USER_COLS = "u.id, u.username, u.display_name, u.avatar_type, u.avatar_version, u.status, u.role";

export function friendIds(userId: string): string[] {
  return (
    db
      .prepare(
        `SELECT CASE WHEN requester_id = ? THEN addressee_id ELSE requester_id END AS fid
         FROM friendships WHERE status = 'accepted' AND (requester_id = ? OR addressee_id = ?)`,
      )
      .all(userId, userId, userId) as { fid: string }[]
  ).map((r) => r.fid);
}

export function areFriends(a: string, b: string) {
  return Boolean(
    db
      .prepare(
        `SELECT 1 FROM friendships WHERE status = 'accepted' AND
         ((requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?))`,
      )
      .get(a, b, b, a),
  );
}

export function isBlocked(a: string, b: string) {
  return Boolean(
    db
      .prepare(
        `SELECT 1 FROM friendships WHERE status = 'blocked' AND
         ((requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?))`,
      )
      .get(a, b, b, a),
  );
}

export function canViewProfile(ownerId: string, viewerId: string | null, isAdmin = false) {
  if (ownerId === viewerId || isAdmin) return true;
  if (viewerId && isBlocked(ownerId, viewerId)) return false;
  const v = getPrefs(ownerId).privacy.profileVisibility;
  if (v === "public") return true;
  if (v === "friends") return Boolean(viewerId && areFriends(ownerId, viewerId));
  return false;
}
