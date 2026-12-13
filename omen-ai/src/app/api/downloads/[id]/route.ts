import { z } from "zod";
import { route, json, parseBody, HttpError } from "@/lib/http";
import { db } from "@/lib/db";
import { cancelDownload, deleteDownloadRecord, pauseDownload, publicDownload, resumeDownload, type DownloadRow } from "@/lib/downloads";

function own(id: string, userId: string) {
  const r = db.prepare("SELECT * FROM downloads WHERE id = ? AND user_id = ?").get(id, userId) as DownloadRow | undefined;
  if (!r) throw new HttpError(404, "Download not found");
  return r;
}

export const POST = route<{ id: string }>({ limit: [60, 60_000] }, async (req, { user, params }) => {
  const { action } = await parseBody(req, z.object({ action: z.enum(["pause", "resume", "cancel", "retry"]) }));
  const row = own(params.id, user.id);
  try {
    if (action === "pause") {
      pauseDownload(row);
      await new Promise((r) => setTimeout(r, 150)); // let the transfer settle so the response reflects it
    }
    else if (action === "resume" || action === "retry") resumeDownload(row);
    else cancelDownload(row);
  } catch (e) {
    throw new HttpError(400, (e as Error).message);
  }
  return json({ download: publicDownload(own(params.id, user.id)) });
});

export const DELETE = route<{ id: string }>({}, async (req, { user, params }) => {
  const row = own(params.id, user.id);
  deleteDownloadRecord(row, req.nextUrl.searchParams.get("file") === "1");
  return json({ ok: true });
});
