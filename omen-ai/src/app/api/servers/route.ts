import { z } from "zod";
import { route, json, parseBody, cleanText, HttpError } from "@/lib/http";
import { db, newId, now } from "@/lib/db";
import { ADAPTERS, ensureServerPoller, parseAddress, refreshServer } from "@/lib/servers";
import { serverJson, type ServerDbRow } from "@/lib/server-rows";

const serverInput = z.object({
  name: cleanText(60).optional(),
  address: z.string().trim().min(1).max(260),
  adapter: z.string().refine((a) => a === "auto" || a in ADAPTERS, "Unknown server type").default("auto"),
});

export const GET = route({}, async (_req, { user }) => {
  ensureServerPoller();
  const rows = db.prepare("SELECT * FROM servers WHERE user_id = ? ORDER BY favorite DESC, created_at ASC").all(user.id) as ServerDbRow[];
  return json({ servers: rows.map(serverJson) });
});

export const POST = route({ limit: [30, 60_000] }, async (req, { user }) => {
  const b = await parseBody(req, serverInput);
  try {
    parseAddress(b.address);
  } catch (e) {
    throw new HttpError(400, (e as Error).message);
  }
  const dupe = db.prepare("SELECT 1 FROM servers WHERE user_id = ? AND address = ? COLLATE NOCASE").get(user.id, b.address);
  if (dupe) throw new HttpError(409, "That server is already in your list.");
  const id = newId();
  db.prepare("INSERT INTO servers (id, user_id, name, address, adapter, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(
    id,
    user.id,
    b.name || b.address,
    b.address,
    b.adapter,
    now(),
  );
  const row = db.prepare("SELECT * FROM servers WHERE id = ?").get(id) as ServerDbRow;
  const { updated } = await refreshServer(row);
  // If the user gave no name, use the server's own MOTD/name when available.
  const u = updated as ServerDbRow;
  if (!b.name && u.motd) {
    db.prepare("UPDATE servers SET name = ? WHERE id = ?").run(u.motd.split("\n")[0].slice(0, 60), id);
  }
  return json({ server: serverJson(db.prepare("SELECT * FROM servers WHERE id = ?").get(id) as ServerDbRow) }, { status: 201 });
});
