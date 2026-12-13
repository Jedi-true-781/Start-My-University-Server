"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CheckCircle2, Download as DlIcon, FileDown, Pause, Play, RotateCw, Trash2, X, XCircle, Info, Link2 } from "lucide-react";
import { useApp } from "@/components/app/AppContext";
import { Badge, Button, Card, EmptyState, ErrorState, PageHeader, Skeleton, Tabs, cx, useConfirm, useLoad, useToast } from "@/components/ui";
import { api, fmtBytes, fmtDuration, timeAgo } from "@/lib/client/api";
import type { Download } from "@/lib/client/types";

const ACTIVE = ["downloading", "queued", "paused"];

export default function DownloadsPage() {
  const { on } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const list = useLoad(() => api<{ downloads: Download[] }>("/api/downloads").then((r) => r.downloads));
  const [tab, setTab] = useState<"active" | "completed" | "history">("active");
  const [url, setUrl] = useState("");
  const [adding, setAdding] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // live progress via SSE
  useEffect(
    () =>
      on("download", (d) => {
        const dl = d as Download;
        list.setData((cur) => (cur?.some((x) => x.id === dl.id) ? cur.map((x) => (x.id === dl.id ? dl : x)) : [dl, ...(cur || [])]));
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [on, list.setData],
  );

  async function add(e: FormEvent) {
    e.preventDefault();
    setAdding(true);
    try {
      const r = await api<{ download: Download }>("/api/downloads", { body: { url } });
      list.setData((cur) => [r.download, ...(cur || []).filter((x) => x.id !== r.download.id)]);
      setUrl("");
      setTab("active");
    } catch (err) {
      toast("error", (err as Error).message);
    } finally {
      setAdding(false);
    }
  }

  async function act(d: Download, action: "pause" | "resume" | "cancel" | "retry") {
    try {
      const r = await api<{ download: Download }>(`/api/downloads/${d.id}`, { body: { action } });
      list.setData((cur) => cur?.map((x) => (x.id === d.id ? r.download : x)) || cur);
    } catch (e) {
      toast("error", (e as Error).message);
    }
  }

  async function remove(d: Download) {
    const withFile = d.status === "completed" && (await confirm({ title: "Delete the file too?", message: `Also delete ${d.filename} from the OMEN server storage? Choose Cancel to only remove it from history.`, confirmLabel: "Delete file", danger: true }));
    await api(`/api/downloads/${d.id}${withFile ? "?file=1" : ""}`, { method: "DELETE" });
    list.setData((cur) => cur?.filter((x) => x.id !== d.id) || cur);
  }

  async function clearFailed() {
    await api("/api/downloads", { method: "DELETE" });
    list.reload(true);
  }

  const all = list.data || [];
  const shown = tab === "active" ? all.filter((d) => ACTIVE.includes(d.status)) : tab === "completed" ? all.filter((d) => d.status === "completed") : all;
  const totalSpeed = all.filter((d) => d.status === "downloading").reduce((n, d) => n + d.speed, 0);

  return (
    <div>
      <PageHeader title="Downloads" subtitle={totalSpeed ? `Downloading at ${fmtBytes(totalSpeed)}/s` : "Real downloads handled by the OMEN server"} icon={<DlIcon className="h-5 w-5" />} />
      <Card className="mb-5 p-4">
        <form onSubmit={add} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Link2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
            <input ref={inputRef} type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Paste a direct download link (mod pack, patch, installer, map…)" required className="field pl-9" aria-label="Download URL" />
          </div>
          <Button type="submit" loading={adding}>
            <DlIcon className="h-4 w-4" /> Download
          </Button>
        </form>
        <p className="mt-2 flex items-start gap-2 text-xs text-faint">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Files are downloaded by the OMEN server into its data folder (your PC when you self-host). When finished, save them to this device with the file button. Pause/resume works when the source supports HTTP range requests.
        </p>
      </Card>

      <div className="mb-4 flex items-center justify-between gap-2">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "active", label: "Active", count: all.filter((d) => ACTIVE.includes(d.status)).length },
            { id: "completed", label: "Completed", count: all.filter((d) => d.status === "completed").length },
            { id: "history", label: "History", count: all.length },
          ]}
        />
        {tab === "history" && all.some((d) => d.status === "failed" || d.status === "canceled") && (
          <Button size="sm" variant="ghost" onClick={clearFailed}>
            Clear failed & canceled
          </Button>
        )}
      </div>

      {list.error && <ErrorState message={list.error} onRetry={() => list.reload()} />}
      {list.loading ? (
        <Skeleton className="h-40" />
      ) : shown.length === 0 ? (
        <EmptyState
          icon={<DlIcon className="h-6 w-6" />}
          title={tab === "active" ? "No active downloads" : tab === "completed" ? "No completed downloads" : "No download history"}
          description="Paste a link above to start a download."
          action={<Button variant="secondary" onClick={() => inputRef.current?.focus()}>Add download</Button>}
        />
      ) : (
        <div className="space-y-3">
          {shown.map((d) => {
            const pct = d.totalBytes ? Math.min(100, (d.downloadedBytes / d.totalBytes) * 100) : null;
            const eta = d.status === "downloading" && d.totalBytes && d.speed ? (d.totalBytes - d.downloadedBytes) / d.speed : null;
            return (
              <Card key={d.id} className="p-4">
                <div className="flex items-start gap-3">
                  <div className={cx("grid h-11 w-11 shrink-0 place-items-center rounded-xl", d.status === "completed" ? "bg-success/15 text-success" : d.status === "failed" || d.status === "canceled" ? "bg-danger/15 text-danger" : "bg-accent/15 text-accent")}>
                    {d.status === "completed" ? <CheckCircle2 className="h-5 w-5" /> : d.status === "failed" || d.status === "canceled" ? <XCircle className="h-5 w-5" /> : <DlIcon className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-semibold">{d.filename === "pending" ? "Connecting…" : d.filename}</h3>
                      <Badge tone={d.status === "completed" ? "success" : d.status === "failed" || d.status === "canceled" ? "danger" : d.status === "paused" ? "warning" : "accent"}>{d.status}</Badge>
                      {!d.resumable && ACTIVE.includes(d.status) && <Badge>not resumable</Badge>}
                    </div>
                    <p className="truncate text-xs text-faint" title={d.url}>
                      {d.url}
                    </p>
                    {ACTIVE.includes(d.status) && (
                      <div className="mt-3">
                        <div className="h-2 overflow-hidden rounded-full bg-surface-hover">
                          <div className={cx("h-full rounded-full transition-all duration-500", d.status === "paused" ? "bg-warning" : "btn-glow", pct === null && d.status === "downloading" && "w-1/3 animate-pulse")} style={pct !== null ? { width: `${pct}%` } : undefined} />
                        </div>
                        <div className="mt-1.5 flex flex-wrap justify-between gap-2 text-xs text-muted">
                          <span>
                            {fmtBytes(d.downloadedBytes)} / {fmtBytes(d.totalBytes)} {pct !== null && `(${pct.toFixed(1)}%)`}
                          </span>
                          {d.status === "downloading" && (
                            <span>
                              {fmtBytes(d.speed)}/s · {eta !== null ? `${fmtDuration(eta)} left` : "calculating…"}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                    {d.status === "completed" && (
                      <p className="mt-1 text-xs text-muted">
                        {fmtBytes(d.totalBytes)} · finished {timeAgo(d.completedAt)}
                      </p>
                    )}
                    {d.error && <p className="mt-1 text-xs text-danger">{d.error}</p>}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    {d.status === "downloading" && d.resumable && (
                      <Button size="icon" variant="ghost" onClick={() => act(d, "pause")} aria-label="Pause">
                        <Pause className="h-4 w-4" />
                      </Button>
                    )}
                    {d.status === "paused" && (
                      <Button size="icon" variant="ghost" onClick={() => act(d, "resume")} aria-label="Resume">
                        <Play className="h-4 w-4" />
                      </Button>
                    )}
                    {d.status === "failed" && (
                      <Button size="icon" variant="ghost" onClick={() => act(d, "retry")} aria-label="Retry">
                        <RotateCw className="h-4 w-4" />
                      </Button>
                    )}
                    {ACTIVE.includes(d.status) && (
                      <Button size="icon" variant="ghost" onClick={() => act(d, "cancel")} aria-label="Cancel download">
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                    {d.status === "completed" && (
                      <a href={`/api/downloads/${d.id}/file`} download>
                        <Button size="icon" variant="ghost" aria-label="Save file to this device">
                          <FileDown className="h-4 w-4" />
                        </Button>
                      </a>
                    )}
                    {!ACTIVE.includes(d.status) && (
                      <Button size="icon" variant="ghost" onClick={() => remove(d)} aria-label="Remove from history">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
