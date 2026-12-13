import { route, json } from "@/lib/http";
import { refreshServer } from "@/lib/servers";
import { ownServer, serverJson, type ServerDbRow } from "@/lib/server-rows";

export const POST = route<{ id: string }>({ limit: [60, 60_000] }, async (_req, { user, params }) => {
  const row = ownServer(params.id, user.id);
  const { updated } = await refreshServer(row);
  return json({ server: serverJson(updated as ServerDbRow) });
});
