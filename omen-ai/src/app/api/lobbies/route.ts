import { z } from "zod";
import { route, json, parseBody, cleanText, HttpError } from "@/lib/http";
import { db, newId, now } from "@/lib/db";
import { toPublicUser, USER_COLS, friendIds } from "@/lib/social";
import { notify } from "@/lib/notifications";

type Row = { id: string; user_id: string; game: string; title: string; description: string; slots: number; server_address: string; created_at: number; expires_at: number };

function listLobbies(viewerId: string) {
  const lobbies = db.prepare("SELECT * FROM lobbies WHERE expires_at > ? ORDER BY created_at DESC LIMIT 100").all(now()) as Row[];
  return lobbies.map((l) => {
    const members = (
      db.prepare(`SELECT ${USER_COLS} FROM lobby_members m JOIN users u ON u.id = m.user_id WHERE m.lobby_id = ? ORDER BY m.joined_at`).all(l.id) as Parameters<typeof toPublicUser>[0][]
    ).map(toPublicUser);
    return {
      id: l.id,
      game: l.game,
      title: l.title,
      description: l.description,
      slots: l.slots,
      serverAddress: l.server_address,
      createdAt: l.created_at,
      expiresAt: l.expires_at,
      hostId: l.user_id,
      members,
      joined: members.some((m) => m.id === viewerId),
      mine: l.user_id === viewerId,
    };
  });
}

export const GET = route({}, async (_req, { user }) => json({ lobbies: listLobbies(user.id) }));

const schema = z.object({
  game: cleanText(60, 1),
  title: cleanText(80, 3),
  description: cleanText(500).default(""),
  slots: z.number().int().min(2).max(100).default(4),
  serverAddress: z.string().trim().max(260).default(""),
  hours: z.number().min(0.5).max(48).default(3),
});

export const POST = route({ limit: [5, 60_000] }, async (req, { user }) => {
  const b = await parseBody(req, schema);
  const active = db.prepare("SELECT COUNT(*) c FROM lobbies WHERE user_id = ? AND expires_at > ?").get(user.id, now()) as { c: number };
  if (active.c >= 3) throw new HttpError(400, "You can host at most 3 active lobbies.");
  const id = newId();
  db.transaction(() => {
    db.prepare("INSERT INTO lobbies (id, user_id, game, title, description, slots, server_address, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
      id, user.id, b.game, b.title, b.description, b.slots, b.serverAddress, now(), now() + b.hours * 3600_000,
    );
    db.prepare("INSERT INTO lobby_members (lobby_id, user_id, joined_at) VALUES (?, ?, ?)").run(id, user.id, now());
  })();
  for (const f of friendIds(user.id))
    notify(f, { type: "friend_activity", title: `${user.display_name} opened a ${b.game} lobby`, body: b.title, link: "/app/multiplayer" });
  return json({ lobbies: listLobbies(user.id) }, { status: 201 });
});
