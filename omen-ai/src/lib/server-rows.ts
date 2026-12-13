import "server-only";
import { HttpError } from "./http";
import { db } from "./db";

export type ServerDbRow = {
  id: string;
  user_id: string;
  name: string;
  address: string;
  adapter: string;
  detected_adapter: string | null;
  favorite: number;
  last_joined: number | null;
  icon: string | null;
  motd: string;
  online: number | null;
  players: number | null;
  max_players: number | null;
  version: string | null;
  ping: number | null;
  error: string | null;
  last_checked: number | null;
  created_at: number;
};

export const serverJson = (r: ServerDbRow) => ({
  id: r.id,
  name: r.name,
  address: r.address,
  adapter: r.adapter,
  detectedAdapter: r.detected_adapter,
  favorite: Boolean(r.favorite),
  lastJoined: r.last_joined,
  icon: r.icon,
  motd: r.motd,
  online: r.online === null ? null : Boolean(r.online),
  players: r.players,
  maxPlayers: r.max_players,
  version: r.version,
  ping: r.ping,
  error: r.error,
  lastChecked: r.last_checked,
  createdAt: r.created_at,
});

export function ownServer(id: string, userId: string) {
  const r = db.prepare("SELECT * FROM servers WHERE id = ? AND user_id = ?").get(id, userId) as ServerDbRow | undefined;
  if (!r) throw new HttpError(404, "Server not found");
  return r;
}
