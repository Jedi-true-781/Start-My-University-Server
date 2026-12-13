import fs from "node:fs";
import { Readable } from "node:stream";
import { route, HttpError } from "@/lib/http";
import { db } from "@/lib/db";
import type { DownloadRow } from "@/lib/downloads";

export const GET = route<{ id: string }>({}, async (_req, { user, params }) => {
  const row = db.prepare("SELECT * FROM downloads WHERE id = ? AND user_id = ?").get(params.id, user.id) as DownloadRow | undefined;
  if (!row || row.status !== "completed") throw new HttpError(404, "File not available");
  if (!fs.existsSync(row.file_path)) throw new HttpError(410, "The file was removed from the server.");
  const stat = fs.statSync(row.file_path);
  const stream = Readable.toWeb(fs.createReadStream(row.file_path)) as ReadableStream;
  return new Response(stream, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Length": String(stat.size),
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(row.filename)}`,
      "X-Content-Type-Options": "nosniff",
    },
  });
});
