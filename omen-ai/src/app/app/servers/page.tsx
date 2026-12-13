"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Copy, Heart, LogIn, Pencil, Plus, RefreshCw, Search, Server as ServerIcon, Signal, Star, Trash2, Users, WifiOff, Info } from "lucide-react";
import { useApp } from "@/components/app/AppContext";
import { Badge, Button, Card, EmptyState, ErrorState, Input, Modal, PageHeader, Select, Skeleton, Spinner, Tabs, cx, useConfirm, useLoad, useToast } from "@/components/ui";
import { api, timeAgo } from "@/lib/client/api";
import type { Server } from "@/lib/client/types";

type Adapter = { id: string; name: string };
type Preview = { status: { online: boolean; motd: string; players: number | null; maxPlayers: number | null; version: string | null; ping: number | null; icon: string | null }; adapter: string } | { error: string };

const ADAPTER_LABEL: Record<string, string> = {
  "minecraft-java": "Minecraft Java",
  "minecraft-bedrock": "Minecraft Bedrock",
  source: "Source / Steam",
  tcp: "TCP",
};

function PingBars({ ping, online }: { ping: number | null; online: boolean | null }) {
  const level = !online || ping === null ? 0 : ping < 60 ? 5 : ping < 120 ? 4 : ping < 200 ? 3 : ping < 350 ? 2 : 1;
  const color = level >= 4 ? "bg-success" : level >= 2 ? "bg-warning" : "bg-danger";
  return (
    <span className="inline-flex items-end gap-[2px]" aria-label={online ? `${ping ?? "?"} ms` : "offline"}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={cx("w-[3px] rounded-sm", i <= level ? color : "bg-surface-hover")} style={{ height: 4 + i * 2.5 }} />
      ))}
    </span>
  );
}

function ServerAvatar({ icon, online }: { icon: string | null; online: boolean | null }) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [icon]);
  return icon && !broken ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={icon} alt="" onError={() => setBroken(true)} className={cx("h-14 w-14 shrink-0 rounded-lg [image-rendering:pixelated]", !online && "grayscale opacity-60")} />
  ) : (
    <span className={cx("grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-accent/30 to-accent-2/20", !online && "grayscale opacity-60")}>
      <ServerIcon className="h-6 w-6 text-accent" />
    </span>
  );
}

export default function ServersPage() {
  const { prefs, on } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const servers = useLoad(() => api<{ servers: Server[] }>("/api/servers").then((r) => r.servers));
  const [adapters, setAdapters] = useState<Adapter[]>([]);
  const [tab, setTab] = useState<"all" | "favorites" | "recent">("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("default");
  const [refreshing, setRefreshing] = useState<Set<string>>(new Set());
  const [refreshingAll, setRefreshingAll] = useState(false);
  const [editing, setEditing] = useState<Server | "new" | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    api<{ adapters: Adapter[] }>("/api/servers/adapters").then((r) => setAdapters(r.adapters));
  }, []);

  // live updates pushed from the background poller / other tabs
  useEffect(
    () =>
      on("server", (raw) => {
        const r = raw as Record<string, unknown>;
        servers.setData((cur) =>
          cur?.map((s) =>
            s.id === r.id
              ? { ...s, online: r.online === null ? null : Boolean(r.online), players: r.players as number | null, maxPlayers: r.max_players as number | null, ping: r.ping as number | null, motd: r.motd as string, version: r.version as string | null, icon: (r.icon as string | null) ?? s.icon, error: r.error as string | null, lastChecked: r.last_checked as number }
              : s,
          ) || cur,
        );
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [on, servers.setData],
  );

  async function refreshAll(silent = false) {
    setRefreshingAll(true);
    try {
      const r = await api<{ servers: Server[] }>("/api/servers/refresh-all", { method: "POST" });
      servers.setData(r.servers);
      if (!silent) toast("success", "Server list refreshed");
    } catch (e) {
      if (!silent) toast("error", (e as Error).message);
    } finally {
      setRefreshingAll(false);
    }
  }

  useEffect(() => {
    if (!prefs.gaming.autoRefreshServers) return;
    const id = setInterval(() => !document.hidden && refreshAll(true), 60_000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs.gaming.autoRefreshServers]);

  async function refreshOne(s: Server) {
    setRefreshing((r) => new Set(r).add(s.id));
    try {
      const r = await api<{ server: Server }>(`/api/servers/${s.id}/refresh`, { method: "POST" });
      servers.setData((cur) => cur?.map((x) => (x.id === s.id ? r.server : x)) || cur);
    } catch (e) {
      toast("error", (e as Error).message);
    } finally {
      setRefreshing((r) => {
        const n = new Set(r);
        n.delete(s.id);
        return n;
      });
    }
  }

  async function patch(s: Server, body: Partial<Server>) {
    const r = await api<{ server: Server }>(`/api/servers/${s.id}`, { method: "PATCH", body });
    servers.setData((cur) => cur?.map((x) => (x.id === s.id ? r.server : x)) || cur);
  }

  async function remove(s: Server) {
    if (!(await confirm({ title: `Remove ${s.name}?`, message: `${s.address} will be removed from your server list.`, danger: true, confirmLabel: "Remove" }))) return;
    await api(`/api/servers/${s.id}`, { method: "DELETE" });
    servers.setData((cur) => cur?.filter((x) => x.id !== s.id) || cur);
  }

  async function join(s: Server) {
    const type = s.detectedAdapter || s.adapter;
    await api(`/api/servers/${s.id}/join`, { method: "POST" }).then(() => servers.reload(true));
    if (type === "source") {
      window.location.href = `steam://connect/${s.address}`;
      toast("info", "Asked Steam to connect to the server.");
    } else if (type === "minecraft-bedrock") {
      const [host, port] = s.address.split(":");
      window.location.href = `minecraft://?addExternalServer=${encodeURIComponent(s.name)}|${host}:${port || 19132}`;
      toast("info", "Opening Minecraft Bedrock to add this server.");
    } else {
      await navigator.clipboard.writeText(s.address).catch(() => {});
      toast("success", `Copied ${s.address} — paste it in Minecraft → Multiplayer → Direct Connect.`);
    }
  }

  const list = useMemo(() => {
    let l = servers.data || [];
    if (tab === "favorites") l = l.filter((s) => s.favorite);
    if (tab === "recent") l = l.filter((s) => s.lastJoined).sort((a, b) => (b.lastJoined || 0) - (a.lastJoined || 0));
    if (q) l = l.filter((s) => `${s.name} ${s.address} ${s.motd} ${s.version}`.toLowerCase().includes(q.toLowerCase()));
    if (sort !== "default" && tab !== "recent")
      l = [...l].sort((a, b) => {
        if (sort === "name") return a.name.localeCompare(b.name);
        if (sort === "players") return (b.players ?? -1) - (a.players ?? -1);
        if (sort === "ping") return (a.online ? (a.ping ?? 9999) : 99999) - (b.online ? (b.ping ?? 9999) : 99999);
        if (sort === "online") return Number(b.online) - Number(a.online);
        return 0;
      });
    return l;
  }, [servers.data, tab, q, sort]);

  const all = servers.data || [];
  const onlineCount = all.filter((s) => s.online).length;

  return (
    <div>
      <PageHeader
        title="Servers"
        subtitle={`${all.length} saved · ${onlineCount} online`}
        icon={<ServerIcon className="h-5 w-5" />}
        actions={
          <>
            <Button variant="secondary" onClick={() => refreshAll()} loading={refreshingAll} disabled={!all.length}>
              {!refreshingAll && <RefreshCw className="h-4 w-4" />} Refresh all
            </Button>
            <Button onClick={() => setEditing("new")}>
              <Plus className="h-4 w-4" /> Add server
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-col gap-2 md:flex-row md:items-center">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { id: "all", label: "All", count: all.length },
            { id: "favorites", label: "Favorites", count: all.filter((s) => s.favorite).length },
            { id: "recent", label: "Recently joined", count: all.filter((s) => s.lastJoined).length },
          ]}
        />
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search servers" className="field pl-9" aria-label="Search servers" />
        </div>
        <Select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort servers"
          className="md:w-48"
          options={[
            { value: "default", label: "Sort: Favorites first" },
            { value: "name", label: "Sort: Name" },
            { value: "players", label: "Sort: Players" },
            { value: "ping", label: "Sort: Ping" },
            { value: "online", label: "Sort: Online first" },
          ]}
        />
      </div>

      {servers.error && <ErrorState message={servers.error} onRetry={() => servers.reload()} />}

      {servers.loading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : list.length === 0 ? (
        <EmptyState
          icon={<ServerIcon className="h-6 w-6" />}
          title={all.length ? "No servers here" : "No servers yet"}
          description={all.length ? "Nothing matches this view." : "Add any server using just its address — e.g. mc.hypixel.net, play.example.com:25565, or a Source server IP:port."}
          action={!all.length && <Button onClick={() => setEditing("new")}><Plus className="h-4 w-4" /> Add server</Button>}
        />
      ) : (
        <Card className="overflow-hidden">
          <ul role="listbox" aria-label="Server list" className="divide-y divide-line">
            {list.map((s) => {
              const busy = refreshing.has(s.id);
              return (
                <li
                  key={s.id}
                  role="option"
                  aria-selected={selected === s.id}
                  onClick={() => setSelected(s.id)}
                  onDoubleClick={() => join(s)}
                  className={cx("group flex cursor-default flex-col gap-3 p-3 transition-colors sm:flex-row sm:items-center sm:p-4", selected === s.id ? "bg-accent/10" : "hover:bg-surface-hover")}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <ServerAvatar icon={s.icon} online={s.online} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="truncate font-semibold">{s.name}</h3>
                        {s.favorite && <Star className="h-3.5 w-3.5 shrink-0 fill-warning text-warning" />}
                        {(s.detectedAdapter || s.adapter !== "auto") && <Badge className="hidden sm:inline-flex">{ADAPTER_LABEL[s.detectedAdapter || s.adapter] || s.adapter}</Badge>}
                      </div>
                      <p className="truncate font-mono text-[13px] text-muted">
                        {s.online === false ? <span className="text-danger">{s.error || "Can't connect to server"}</span> : s.motd || (s.online === null ? "Pinging…" : "—")}
                      </p>
                      <p className="truncate text-xs text-faint">
                        {s.address}
                        {s.version && ` · ${s.version}`} · checked {timeAgo(s.lastChecked)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="text-right text-sm">
                      <div className="flex items-center justify-end gap-2">
                        {busy ? <Spinner className="h-4 w-4" /> : s.online ? <PingBars ping={s.ping} online={s.online} /> : <WifiOff className="h-4 w-4 text-danger" />}
                        <span className={cx("tabular-nums", s.online ? "text-fg" : "text-faint")}>{s.online ? `${s.ping ?? "?"} ms` : "Offline"}</span>
                      </div>
                      {s.online && (
                        <div className="mt-0.5 flex items-center justify-end gap-1 text-xs tabular-nums text-muted">
                          <Users className="h-3 w-3" /> {s.players ?? "?"} / {s.maxPlayers ?? "?"}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-1">
                      <Button size="sm" onClick={(e) => (e.stopPropagation(), join(s))} disabled={!s.online} title="Join server">
                        <LogIn className="h-3.5 w-3.5" /> Join
                      </Button>
                      <Button size="icon" variant="ghost" onClick={(e) => (e.stopPropagation(), refreshOne(s))} aria-label="Refresh server" disabled={busy}>
                        <RefreshCw className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={(e) => (e.stopPropagation(), patch(s, { favorite: !s.favorite }))} aria-label={s.favorite ? "Unfavorite" : "Favorite"} aria-pressed={s.favorite}>
                        <Heart className={cx("h-4 w-4", s.favorite && "fill-danger text-danger")} />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={(e) => (e.stopPropagation(), navigator.clipboard.writeText(s.address), toast("success", "Address copied"))} aria-label="Copy address">
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={(e) => (e.stopPropagation(), setEditing(s))} aria-label="Edit server">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={(e) => (e.stopPropagation(), remove(s))} aria-label="Remove server">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <p className="mt-4 flex items-start gap-2 text-xs text-faint">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        Status is queried by the OMEN server using each game&apos;s own protocol (Minecraft Java Server List Ping, Bedrock RakNet ping, Valve A2S). Ping is measured from the
        OMEN server, not your PC. Favorite servers are re-checked every 5 minutes and you&apos;re notified when they go online or offline.
      </p>

      <ServerEditor
        server={editing}
        adapters={adapters}
        onClose={() => setEditing(null)}
        onSaved={(s, isNew) => {
          servers.setData((cur) => (isNew ? [...(cur || []), s] : cur?.map((x) => (x.id === s.id ? s : x)) || cur));
          setEditing(null);
          toast("success", isNew ? `${s.name} added` : "Server updated");
          if (!isNew) refreshOne(s);
        }}
      />
    </div>
  );
}

function ServerEditor({ server, adapters, onClose, onSaved }: { server: Server | "new" | null; adapters: Adapter[]; onClose: () => void; onSaved: (s: Server, isNew: boolean) => void }) {
  const isNew = server === "new";
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [adapter, setAdapter] = useState("auto");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (server === "new") {
      setName("");
      setAddress("");
      setAdapter("auto");
    } else if (server) {
      setName(server.name);
      setAddress(server.address);
      setAdapter(server.adapter);
    }
    setPreview(null);
    setError("");
  }, [server]);

  async function test() {
    if (!address.trim()) return;
    setTesting(true);
    setPreview(null);
    try {
      setPreview(await api<Preview>("/api/servers/preview", { body: { address, adapter } }));
    } catch (e) {
      setPreview({ error: (e as Error).message });
    } finally {
      setTesting(false);
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const r = isNew
        ? await api<{ server: Server }>("/api/servers", { body: { name: name || undefined, address, adapter } })
        : await api<{ server: Server }>(`/api/servers/${(server as Server).id}`, { method: "PATCH", body: { name: name || address, address, adapter } });
      onSaved(r.server, isNew);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={!!server} onClose={onClose} title={isNew ? "Add server" : "Edit server"}>
      <form onSubmit={save} className="space-y-4">
        {error && <ErrorState message={error} />}
        <Input label="Server address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="play.example.com or 203.0.113.5:25565" required autoFocus hint="Only the address is required — port is optional." />
        <Input label="Server name (optional)" value={name} onChange={(e) => setName(e.target.value)} placeholder="Uses the server's MOTD if left blank" maxLength={60} />
        <Select label="Game / protocol" value={adapter} onChange={(e) => setAdapter(e.target.value)} options={(adapters.length ? adapters : [{ id: "auto", name: "Auto-detect" }]).map((a) => ({ value: a.id, label: a.name }))} />
        <div className="rounded-xl border border-line p-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Connection test</span>
            <Button type="button" size="sm" variant="secondary" onClick={test} loading={testing} disabled={!address.trim()}>
              <Signal className="h-3.5 w-3.5" /> Test
            </Button>
          </div>
          {preview &&
            ("error" in preview ? (
              <p className="mt-2 text-sm text-danger">Offline or unreachable: {preview.error}</p>
            ) : (
              <div className="mt-3 flex items-center gap-3">
                <ServerAvatar icon={preview.status.icon} online />
                <div className="min-w-0 text-sm">
                  <div className="truncate font-mono text-muted">{preview.status.motd || "(no MOTD)"}</div>
                  <div className="text-xs text-faint">
                    {ADAPTER_LABEL[preview.adapter]} · {preview.status.players ?? "?"}/{preview.status.maxPlayers ?? "?"} players · {preview.status.ping} ms
                    {preview.status.version && ` · ${preview.status.version}`}
                  </div>
                </div>
              </div>
            ))}
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {isNew ? "Add server" : "Save"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
