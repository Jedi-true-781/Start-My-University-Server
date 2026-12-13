import "server-only";
import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { DATA_DIR, db, newId, now } from "./db";
import { resolveSafe } from "./net-guard";
import { emitTo } from "./events";
import { notify } from "./notifications";

/**
 * Real download tasks executed by the OMEN server process.
 * Files are written to <OMEN_DATA_DIR>/downloads/<userId>/ and can be
 * retrieved through /api/downloads/:id/file. Pause/resume uses HTTP Range
 * requests when the origin advertises `Accept-Ranges: bytes`.
 */

export type DownloadRow = {
  id: string;
  user_id: string;
  url: string;
  filename: string;
  file_path: string;
  total_bytes: number | null;
  downloaded_bytes: number;
  status: "queued" | "downloading" | "paused" | "completed" | "failed" | "canceled";
  resumable: number;
  speed: number;
  error: string | null;
  created_at: number;
  completed_at: number | null;
};

const MAX_BYTES = Number(process.env.DOWNLOAD_MAX_BYTES || 4 * 1024 ** 3);
const MAX_CONCURRENT = Number(process.env.DOWNLOAD_MAX_CONCURRENT || 3);

type Active = { controller: AbortController; reason?: "pause" | "cancel" };
const g = globalThis as unknown as { __omenDl?: Map<string, Active>; __omenDlBoot?: boolean };
const active = (g.__omenDl ??= new Map());

// After a restart, nothing is actually running any more.
if (!g.__omenDlBoot) {
  g.__omenDlBoot = true;
  try {
    db.prepare("UPDATE downloads SET status = 'paused', speed = 0 WHERE status IN ('downloading', 'queued') AND resumable = 1").run();
    db.prepare(
      "UPDATE downloads SET status = 'failed', speed = 0, error = 'Interrupted by server restart' WHERE status IN ('downloading', 'queued')",
    ).run();
  } catch {}
}

export const publicDownload = (r: DownloadRow) => ({
  id: r.id,
  url: r.url,
  filename: r.filename,
  totalBytes: r.total_bytes,
  downloadedBytes: r.downloaded_bytes,
  status: r.status,
  resumable: Boolean(r.resumable),
  speed: r.speed,
  error: r.error,
  createdAt: r.created_at,
  completedAt: r.completed_at,
});

function get(id: string) {
  return db.prepare("SELECT * FROM downloads WHERE id = ?").get(id) as DownloadRow | undefined;
}

function update(id: string, fields: Partial<DownloadRow>) {
  const keys = Object.keys(fields);
  if (!keys.length) return;
  db.prepare(`UPDATE downloads SET ${keys.map((k) => `${k} = @${k}`).join(", ")} WHERE id = @id`).run({ ...fields, id });
  const row = get(id);
  if (row) emitTo(row.user_id, { type: "download", payload: publicDownload(row) });
}

function sanitizeFilename(name: string) {
  const base = name.replace(/[/\\?%*:|"<>\u0000-\u001f]/g, "_").replace(/^\.+/, "").trim();
  return (base || "download").slice(0, 150);
}

function filenameFrom(url: URL, disposition: string | null) {
  const m = disposition?.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
  if (m) {
    try {
      return sanitizeFilename(decodeURIComponent(m[1]));
    } catch {
      return sanitizeFilename(m[1]);
    }
  }
  const last = url.pathname.split("/").filter(Boolean).pop();
  return sanitizeFilename(last ? decodeURIComponent(last) : url.hostname);
}

/** fetch with manual redirect handling so every hop passes the SSRF guard. */
async function safeFetch(url: string, init: RequestInit, hops = 0): Promise<Response> {
  const u = new URL(url);
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("Only http(s) URLs are supported");
  await resolveSafe(u.hostname);
  const res = await fetch(u, { ...init, redirect: "manual", headers: { "User-Agent": "OMEN-AI-Downloader/1.0", ...(init.headers || {}) } });
  if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
    if (hops >= 5) throw new Error("Too many redirects");
    return safeFetch(new URL(res.headers.get("location")!, u).toString(), init, hops + 1);
  }
  return res;
}

export function createDownload(userId: string, url: string, filename?: string) {
  const running = db
    .prepare("SELECT COUNT(*) c FROM downloads WHERE user_id = ? AND status IN ('downloading','queued')")
    .get(userId) as { c: number };
  if (running.c >= MAX_CONCURRENT) throw new Error(`You can run at most ${MAX_CONCURRENT} downloads at once.`);
  const id = newId();
  const dir = path.join(DATA_DIR, "downloads", userId);
  fs.mkdirSync(dir, { recursive: true });
  const name = sanitizeFilename(filename || "pending");
  db.prepare(
    `INSERT INTO downloads (id, user_id, url, filename, file_path, status, created_at) VALUES (?, ?, ?, ?, ?, 'queued', ?)`,
  ).run(id, userId, url, name, path.join(dir, `${id}.part`), now());
  void run(id, !filename);
  return get(id)!;
}

async function run(id: string, detectName: boolean) {
  const row = get(id);
  if (!row || active.has(id)) return;
  const controller = new AbortController();
  const entry: Active = { controller };
  active.set(id, entry);
  update(id, { status: "downloading", error: null });

  let downloaded = row.downloaded_bytes;
  try {
    const headers: Record<string, string> = {};
    if (downloaded > 0) headers.Range = `bytes=${downloaded}-`;
    const res = await safeFetch(row.url, { signal: controller.signal, headers });
    if (!res.ok || !res.body) throw new Error(`Server responded with HTTP ${res.status}`);

    let append = res.status === 206 && downloaded > 0;
    if (!append) downloaded = 0; // server ignored Range → restart from scratch
    const len = Number(res.headers.get("content-length")) || null;
    const total = append && len ? downloaded + len : len;
    if (total && total > MAX_BYTES) throw new Error(`File exceeds the ${Math.round(MAX_BYTES / 1024 ** 2)} MB limit`);
    const resumable = res.headers.get("accept-ranges") === "bytes" || res.status === 206 ? 1 : 0;
    const fields: Partial<DownloadRow> = { total_bytes: total, resumable, downloaded_bytes: downloaded };
    if (detectName && row.filename === "pending") fields.filename = filenameFrom(new URL(res.url || row.url), res.headers.get("content-disposition"));
    update(id, fields);

    const out = fs.createWriteStream(row.file_path, { flags: append ? "a" : "w" });
    let windowStart = Date.now();
    let windowBytes = 0;
    let lastEmit = 0;
    const reader = Readable.fromWeb(res.body as import("node:stream/web").ReadableStream<Uint8Array>);
    for await (const chunk of reader) {
      const buf = chunk as Buffer;
      if (!out.write(buf)) await new Promise((r) => out.once("drain", r));
      downloaded += buf.length;
      windowBytes += buf.length;
      if (downloaded > MAX_BYTES) throw new Error("File exceeds the size limit");
      const t = Date.now();
      if (t - lastEmit > 750) {
        const speed = Math.round((windowBytes * 1000) / Math.max(1, t - windowStart));
        if (t - windowStart > 3000) {
          windowStart = t;
          windowBytes = 0;
        }
        lastEmit = t;
        update(id, { downloaded_bytes: downloaded, speed });
      }
    }
    await new Promise<void>((r, j) => out.end((e?: Error | null) => (e ? j(e) : r())));
    append = false;
    const fresh = get(id)!;
    const finalPath = path.join(path.dirname(fresh.file_path), `${id}-${fresh.filename}`);
    fs.renameSync(fresh.file_path, finalPath);
    update(id, {
      status: "completed",
      downloaded_bytes: downloaded,
      total_bytes: downloaded,
      speed: 0,
      file_path: finalPath,
      completed_at: now(),
    });
    notify(row.user_id, { type: "download", title: "Download complete", body: fresh.filename, link: "/app/downloads" });
  } catch (e) {
    const reason = entry.reason;
    if (reason === "pause") {
      update(id, { status: "paused", speed: 0, downloaded_bytes: downloaded });
    } else if (reason === "cancel") {
      const r = get(id);
      if (r) fs.rm(r.file_path, { force: true }, () => {});
      update(id, { status: "canceled", speed: 0 });
    } else {
      const msg = (e as Error).message || "Download failed";
      update(id, { status: "failed", speed: 0, error: msg.slice(0, 200), downloaded_bytes: downloaded });
      notify(row.user_id, { type: "download", title: "Download failed", body: `${row.filename}: ${msg}`, link: "/app/downloads" });
    }
  } finally {
    active.delete(id);
  }
}

export function pauseDownload(row: DownloadRow) {
  if (!row.resumable) throw new Error("This server does not support resuming, so the download can't be paused.");
  const a = active.get(row.id);
  if (!a) throw new Error("Download is not running");
  a.reason = "pause";
  a.controller.abort();
}

export function resumeDownload(row: DownloadRow) {
  if (row.status !== "paused" && row.status !== "failed") throw new Error("Download is not paused");
  void run(row.id, row.filename === "pending");
}

export function cancelDownload(row: DownloadRow) {
  const a = active.get(row.id);
  if (a) {
    a.reason = "cancel";
    a.controller.abort();
  } else if (row.status !== "completed") {
    fs.rm(row.file_path, { force: true }, () => {});
    update(row.id, { status: "canceled", speed: 0 });
  }
}

export function deleteDownloadRecord(row: DownloadRow, deleteFile: boolean) {
  if (active.has(row.id)) cancelDownload(row);
  if (deleteFile) fs.rm(row.file_path, { force: true }, () => {});
  db.prepare("DELETE FROM downloads WHERE id = ?").run(row.id);
}
