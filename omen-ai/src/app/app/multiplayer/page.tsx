"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { Clock, Copy, LogIn, LogOut, Plus, Server, Swords, Trash2, Users, Gamepad2 } from "lucide-react";
import { useApp } from "@/components/app/AppContext";
import { Avatar, Badge, Button, Card, EmptyState, ErrorState, Input, Modal, PageHeader, Select, Skeleton, Textarea, useConfirm, useLoad, useToast } from "@/components/ui";
import { GameCover } from "@/components/GameCover";
import { api, timeAgo } from "@/lib/client/api";
import { CATALOG, coverFor } from "@/lib/catalog";
import type { PublicUser } from "@/lib/client/types";

type Lobby = { id: string; game: string; title: string; description: string; slots: number; serverAddress: string; createdAt: number; expiresAt: number; hostId: string; members: PublicUser[]; joined: boolean; mine: boolean };

export default function MultiplayerPage() {
  const { user } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const lobbies = useLoad(() => api<{ lobbies: Lobby[] }>("/api/lobbies").then((r) => r.lobbies));
  const friends = useLoad(() => api<{ friends: { user: PublicUser }[] }>("/api/friends").then((r) => r.friends.map((f) => f.user)));
  const [creating, setCreating] = useState(false);
  const [gameFilter, setGameFilter] = useState("all");

  const games = useMemo(() => Array.from(new Set((lobbies.data || []).map((l) => l.game))).sort(), [lobbies.data]);
  const shown = (lobbies.data || []).filter((l) => gameFilter === "all" || l.game === gameFilter);
  const mpGames = CATALOG.filter((g) => g.multiplayer).slice(0, 12);

  async function join(l: Lobby) {
    try {
      const r = await api<{ serverAddress: string }>(`/api/lobbies/${l.id}/join`, { method: "POST" });
      if (r.serverAddress) {
        await navigator.clipboard.writeText(r.serverAddress).catch(() => {});
        toast("success", `Joined! Server address ${r.serverAddress} copied.`);
      } else toast("success", "Joined lobby");
      lobbies.reload(true);
    } catch (e) {
      toast("error", (e as Error).message);
    }
  }

  async function leave(l: Lobby) {
    await api(`/api/lobbies/${l.id}/join`, { method: "DELETE" });
    lobbies.reload(true);
  }

  async function close(l: Lobby) {
    if (!(await confirm({ title: "Close lobby?", message: "Members will no longer see it.", danger: true, confirmLabel: "Close lobby" }))) return;
    await api(`/api/lobbies/${l.id}`, { method: "DELETE" });
    lobbies.reload(true);
  }

  const onlineFriends = (friends.data || []).filter((f) => f.online);

  return (
    <div>
      <PageHeader
        title="Multiplayer"
        subtitle="Find a squad, open a lobby, and jump into a game together"
        icon={<Swords className="h-5 w-5" />}
        actions={
          <>
            <Link href="/app/servers">
              <Button variant="secondary">
                <Server className="h-4 w-4" /> Server browser
              </Button>
            </Link>
            <Button onClick={() => setCreating(true)}>
              <Plus className="h-4 w-4" /> Open lobby
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div>
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold tracking-widest text-faint">LOOKING FOR GROUP</h2>
            <Select value={gameFilter} onChange={(e) => setGameFilter(e.target.value)} options={[{ value: "all", label: "All games" }, ...games.map((g) => ({ value: g, label: g }))]} aria-label="Filter by game" className="w-48" />
          </div>
          {lobbies.error && <ErrorState message={lobbies.error} onRetry={() => lobbies.reload()} />}
          {lobbies.loading ? (
            <Skeleton className="h-48" />
          ) : shown.length === 0 ? (
            <EmptyState icon={<Swords className="h-6 w-6" />} title="No open lobbies" description="Open one and your friends will be notified." action={<Button onClick={() => setCreating(true)}>Open lobby</Button>} />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {shown.map((l) => {
                const full = l.members.length >= l.slots;
                return (
                  <Card key={l.id} hover className="flex flex-col p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Badge tone="blue">
                          <Gamepad2 className="h-3 w-3" /> {l.game}
                        </Badge>
                        <h3 className="mt-2 font-semibold">{l.title}</h3>
                      </div>
                      <Badge tone={full ? "danger" : "success"}>
                        {l.members.length}/{l.slots}
                      </Badge>
                    </div>
                    {l.description && <p className="mt-1.5 line-clamp-2 text-sm text-muted">{l.description}</p>}
                    <div className="mt-3 flex -space-x-2">
                      {l.members.slice(0, 8).map((m) => (
                        <Link key={m.id} href={`/app/u/${m.username}`} title={m.displayName} className="rounded-full ring-2 ring-[var(--surface-solid)]">
                          <Avatar src={m.avatarUrl} name={m.displayName} size={30} />
                        </Link>
                      ))}
                    </div>
                    <div className="mt-3 flex items-center gap-3 text-xs text-faint">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" /> opened {timeAgo(l.createdAt)}
                      </span>
                      {l.serverAddress && (l.joined || l.mine) && (
                        <button onClick={() => (navigator.clipboard.writeText(l.serverAddress), toast("success", "Address copied"))} className="flex items-center gap-1 hover:text-fg">
                          <Copy className="h-3 w-3" /> {l.serverAddress}
                        </button>
                      )}
                    </div>
                    <div className="mt-4 flex gap-2">
                      {l.mine ? (
                        <Button size="sm" variant="secondary" onClick={() => close(l)}>
                          <Trash2 className="h-3.5 w-3.5" /> Close lobby
                        </Button>
                      ) : l.joined ? (
                        <Button size="sm" variant="secondary" onClick={() => leave(l)}>
                          <LogOut className="h-3.5 w-3.5" /> Leave
                        </Button>
                      ) : (
                        <Button size="sm" onClick={() => join(l)} disabled={full}>
                          <LogIn className="h-3.5 w-3.5" /> {full ? "Full" : "Join"}
                        </Button>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          <h2 className="mb-3 mt-10 font-display text-sm font-bold tracking-widest text-faint">POPULAR MULTIPLAYER GAMES</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {mpGames.map((g) => (
              <Link key={g.slug} href={`/app/discover/${g.slug}`} className="group overflow-hidden rounded-xl border border-line glass-hover">
                <GameCover src={coverFor(g)} title={g.title} />
                <div className="truncate px-3 py-2 text-sm font-medium">{g.title}</div>
              </Link>
            ))}
          </div>
        </div>

        <Card className="h-fit p-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <Users className="h-4 w-4 text-accent" /> Friends online ({onlineFriends.length})
          </h3>
          {onlineFriends.length ? (
            <div className="space-y-1">
              {onlineFriends.map((f) => (
                <Link key={f.id} href={`/app/u/${f.username}`} className="flex items-center gap-3 rounded-lg p-2 hover:bg-surface-hover">
                  <Avatar src={f.avatarUrl} name={f.displayName} size={32} online />
                  <span className="truncate text-sm">{f.displayName}</span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted">No friends online. Opening a lobby notifies all your friends.</p>
          )}
        </Card>
      </div>
      <CreateLobby open={creating} onClose={() => setCreating(false)} onCreated={() => (setCreating(false), lobbies.reload(true), toast("success", "Lobby opened — friends notified"))} hostName={user.displayName} />
    </div>
  );
}

function CreateLobby({ open, onClose, onCreated, hostName }: { open: boolean; onClose: () => void; onCreated: () => void; hostName: string }) {
  const toast = useToast();
  const [f, setF] = useState({ game: "", title: "", description: "", slots: 4, serverAddress: "", hours: 3 });
  const [loading, setLoading] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await api("/api/lobbies", { body: { ...f, slots: Number(f.slots), hours: Number(f.hours) } });
      setF({ game: "", title: "", description: "", slots: 4, serverAddress: "", hours: 3 });
      onCreated();
    } catch (err) {
      toast("error", (err as Error).message);
    } finally {
      setLoading(false);
    }
  }
  return (
    <Modal open={open} onClose={onClose} title="Open a lobby">
      <form onSubmit={submit} className="space-y-4">
        <Input label="Game" value={f.game} onChange={(e) => setF({ ...f, game: e.target.value })} list="lobby-games" required maxLength={60} autoFocus />
        <datalist id="lobby-games">
          {CATALOG.filter((g) => g.multiplayer).map((g) => (
            <option key={g.slug} value={g.title} />
          ))}
        </datalist>
        <Input label="Title" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder={`${hostName}'s squad — chill ranked`} required minLength={3} maxLength={80} />
        <Textarea label="Details (optional)" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} maxLength={500} placeholder="Region, rank, mic required…" />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Player slots" type="number" min={2} max={100} value={f.slots} onChange={(e) => setF({ ...f, slots: Number(e.target.value) })} />
          <Select label="Open for" value={String(f.hours)} onChange={(e) => setF({ ...f, hours: Number(e.target.value) })} options={[{ value: "1", label: "1 hour" }, { value: "3", label: "3 hours" }, { value: "8", label: "8 hours" }, { value: "24", label: "24 hours" }]} />
        </div>
        <Input label="Server address (optional)" value={f.serverAddress} onChange={(e) => setF({ ...f, serverAddress: e.target.value })} maxLength={260} placeholder="Shared with players who join" />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            Open lobby
          </Button>
        </div>
      </form>
    </Modal>
  );
}
