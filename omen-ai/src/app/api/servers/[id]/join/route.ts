import { route, json } from "@/lib/http";
import { db, now } from "@/lib/db";
import { ownServer, serverJson } from "@/lib/server-rows";

/** Marks a server as joined (recently-joined list). The actual connect happens in the game client. */
export const POST = route<{ id: string }>({}, async (_req, { user, params }) => {
  ownServer(params.id, user.id);
  db.prepare("UPDATE servers SET last_joined = ? WHERE id = ?").run(now(), params.id);
  return json({ server: serverJson(ownServer(params.id, user.id)) });
});
