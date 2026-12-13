import { z } from "zod";
import { route, json, parseBody, cleanText, HttpError } from "@/lib/http";
import { db } from "@/lib/db";
import { ADAPTERS, parseAddress } from "@/lib/servers";
import { ownServer, serverJson } from "@/lib/server-rows";

const patch = z.object({
  name: cleanText(60, 1).optional(),
  address: z.string().trim().min(1).max(260).optional(),
  adapter: z.string().refine((a) => a === "auto" || a in ADAPTERS, "Unknown server type").optional(),
  favorite: z.boolean().optional(),
});

export const PATCH = route<{ id: string }>({}, async (req, { user, params }) => {
  const cur = ownServer(params.id, user.id);
  const b = await parseBody(req, patch);
  if (b.address) {
    try {
      parseAddress(b.address);
    } catch (e) {
      throw new HttpError(400, (e as Error).message);
    }
  }
  const addressChanged = (b.address && b.address !== cur.address) || (b.adapter && b.adapter !== cur.adapter);
  db.prepare(
    `UPDATE servers SET name = COALESCE(?, name), address = COALESCE(?, address), adapter = COALESCE(?, adapter),
     favorite = COALESCE(?, favorite) ${addressChanged ? ", detected_adapter = NULL, online = NULL, icon = NULL" : ""} WHERE id = ?`,
  ).run(b.name ?? null, b.address ?? null, b.adapter ?? null, b.favorite === undefined ? null : b.favorite ? 1 : 0, params.id);
  return json({ server: serverJson(ownServer(params.id, user.id)) });
});

export const DELETE = route<{ id: string }>({}, async (_req, { user, params }) => {
  ownServer(params.id, user.id);
  db.prepare("DELETE FROM servers WHERE id = ?").run(params.id);
  return json({ ok: true });
});
