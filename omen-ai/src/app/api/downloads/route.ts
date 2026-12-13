import { z } from "zod";
import { route, json, parseBody, HttpError, safeUrl } from "@/lib/http";
import { db } from "@/lib/db";
import { createDownload, publicDownload, type DownloadRow } from "@/lib/downloads";

export const GET = route({}, async (_req, { user }) => {
  const rows = db.prepare("SELECT * FROM downloads WHERE user_id = ? ORDER BY created_at DESC LIMIT 300").all(user.id) as DownloadRow[];
  return json({ downloads: rows.map(publicDownload) });
});

const schema = z.object({ url: safeUrl.refine((u) => u.length > 0, "URL is required"), filename: z.string().trim().max(150).optional() });

export const POST = route({ limit: [10, 60_000] }, async (req, { user }) => {
  const b = await parseBody(req, schema);
  try {
    return json({ download: publicDownload(createDownload(user.id, b.url, b.filename || undefined)) }, { status: 201 });
  } catch (e) {
    throw new HttpError(400, (e as Error).message);
  }
});

/** Clear finished entries from history (files of completed downloads are kept unless deleteFiles). */
export const DELETE = route({}, async (req, { user }) => {
  const r = db.prepare("DELETE FROM downloads WHERE user_id = ? AND status IN ('failed','canceled')").run(user.id);
  return json({ ok: true, removed: r.changes });
});
