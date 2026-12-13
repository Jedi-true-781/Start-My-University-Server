import { route, json } from "@/lib/http";
import { db } from "@/lib/db";
import { refreshServer } from "@/lib/servers";
import { serverJson, type ServerDbRow } from "@/lib/server-rows";

export const POST = route({ limit: [6, 60_000] }, async (_req, { user }) => {
  const rows = db.prepare("SELECT * FROM servers WHERE user_id = ? LIMIT 200").all(user.id) as ServerDbRow[];
  // query in small parallel batches
  for (let i = 0; i < rows.length; i += 8) await Promise.all(rows.slice(i, i + 8).map((r) => refreshServer(r).catch(() => null)));
  const fresh = db.prepare("SELECT * FROM servers WHERE user_id = ? ORDER BY favorite DESC, created_at ASC").all(user.id) as ServerDbRow[];
  return json({ servers: fresh.map(serverJson) });
});
