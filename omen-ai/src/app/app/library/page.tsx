"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  Folder,
  FolderPlus,
  Heart,
  HardDrive,
  LayoutGrid,
  Library,
  List,
  MoreVertical,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
  ArrowUpCircle,
  Clock,
  Info,
} from "lucide-react";
import { useApp } from "@/components/app/AppContext";
import { Badge, Button, Card, EmptyState, ErrorState, Input, Modal, PageHeader, Select, Skeleton, Textarea, cx, useConfirm, useLoad, useToast } from "@/components/ui";
import { GameCover } from "@/components/GameCover";
import { api, timeAgo } from "@/lib/client/api";
import { launchGame } from "@/lib/client/launcher";
import type { Game } from "@/lib/client/types";
import { GameEditor } from "@/components/GameEditor";

type Collection = { id: string; name: string };
type Filter = "all" | "favorites" | "recent" | "installed" | `col:${string}`;


const STATUS_META = {
  installed: { label: "Installed", tone: "success" as const, icon: CheckCircle2 },
  not_installed: { label: "Not installed", tone: "default" as const, icon: HardDrive },
  update_available: { label: "Update available", tone: "warning" as const, icon: ArrowUpCircle },
};

export default function LibraryPage() {
  const { prefs } = useApp();
  const toast = useToast();
  const confirm = useConfirm();
  const games = useLoad(() => api<{ games: Game[] }>("/api/games").then((r) => r.games));
  const cols = useLoad(() => api<{ collections: Collection[] }>("/api/collections").then((r) => r.collections));
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState("title");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [editing, setEditing] = useState<Game | "new" | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [newCol, setNewCol] = useState<string | null>(null);

  useEffect(() => {
    const close = () => setMenu(null);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

  const list = useMemo(() => {
    let l = games.data || [];
    if (q) l = l.filter((g) => `${g.title} ${g.description} ${g.category}`.toLowerCase().includes(q.toLowerCase()));
    if (cat !== "all") l = l.filter((g) => g.category === cat);
    if (filter === "favorites") l = l.filter((g) => g.favorite);
    if (filter === "recent") l = l.filter((g) => g.lastPlayed);
    if (filter === "installed") l = l.filter((g) => g.installStatus !== "not_installed");
    if (filter.startsWith("col:")) l = l.filter((g) => g.collectionIds.includes(filter.slice(4)));
    return [...l].sort((a, b) =>
      sort === "recent" || filter === "recent"
        ? (b.lastPlayed || 0) - (a.lastPlayed || 0)
        : sort === "added"
          ? b.createdAt - a.createdAt
          : sort === "plays"
            ? b.playCount - a.playCount
            : a.title.localeCompare(b.title),
    );
  }, [games.data, q, cat, filter, sort]);

  const usedCats = Array.from(new Set((games.data || []).map((g) => g.category))).sort();

  async function play(g: Game) {
    const r = await launchGame(g, prefs.gaming.companionUrl);
    toast(r.ok ? "success" : "error", r.message);
    if (r.ok) {
      await api(`/api/games/${g.id}/played`, { method: "POST" }).catch(() => {});
      games.setData((cur) => cur?.map((x) => (x.id === g.id ? { ...x, lastPlayed: Date.now(), playCount: x.playCount + 1 } : x)) || cur);
    }
  }

  async function patch(g: Game, body: Partial<Game>) {
    try {
      const r = await api<{ game: Game }>(`/api/games/${g.id}`, { method: "PATCH", body });
      games.setData((cur) => cur?.map((x) => (x.id === g.id ? { ...r.game, collectionIds: x.collectionIds } : x)) || cur);
    } catch (e) {
      toast("error", (e as Error).message);
    }
  }

  async function remove(g: Game) {
    if (!(await confirm({ title: `Remove ${g.title}?`, message: "This removes the game from your OMEN library. It does not uninstall anything from your PC.", danger: true, confirmLabel: "Remove" }))) return;
    await api(`/api/games/${g.id}`, { method: "DELETE" });
    games.setData((cur) => cur?.filter((x) => x.id !== g.id) || cur);
    toast("success", `${g.title} removed`);
  }

  async function toggleCollection(g: Game, colId: string) {
    const add = !g.collectionIds.includes(colId);
    await api(`/api/collections/${colId}/games`, { body: { gameId: g.id, add } });
    games.setData((cur) => cur?.map((x) => (x.id === g.id ? { ...x, collectionIds: add ? [...x.collectionIds, colId] : x.collectionIds.filter((c) => c !== colId) } : x)) || cur);
  }

  async function createCollection(e: FormEvent) {
    e.preventDefault();
    if (!newCol?.trim()) return;
    try {
      await api("/api/collections", { body: { name: newCol } });
      setNewCol(null);
      cols.reload(true);
    } catch (err) {
      toast("error", (err as Error).message);
    }
  }

  async function deleteCollection(c: Collection) {
    if (!(await confirm({ title: `Delete “${c.name}”?`, message: "Games stay in your library.", danger: true, confirmLabel: "Delete" }))) return;
    await api(`/api/collections/${c.id}`, { method: "DELETE" });
    if (filter === `col:${c.id}`) setFilter("all");
    cols.reload(true);
    games.reload(true);
  }

  const counts = {
    all: games.data?.length ?? 0,
    favorites: games.data?.filter((g) => g.favorite).length ?? 0,
    recent: games.data?.filter((g) => g.lastPlayed).length ?? 0,
    installed: games.data?.filter((g) => g.installStatus !== "not_installed").length ?? 0,
  };

  return (
    <div>
      <PageHeader
        title="Game Library"
        subtitle="All your games, collections and launchers in one place"
        icon={<Library className="h-5 w-5" />}
        actions={
          <Button onClick={() => setEditing("new")}>
            <Plus className="h-4 w-4" /> Add game
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[230px_1fr]">
        {/* Filters / collections */}
        <Card className="h-fit p-3">
          {(
            [
              ["all", "All games", Library, counts.all],
              ["favorites", "Favorites", Heart, counts.favorites],
              ["recent", "Recently played", Clock, counts.recent],
              ["installed", "Installed", HardDrive, counts.installed],
            ] as const
          ).map(([id, label, Icon, n]) => (
            <button
              key={id}
              onClick={() => setFilter(id)}
              className={cx("flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm", filter === id ? "bg-accent/14 text-fg" : "text-muted hover:bg-surface-hover hover:text-fg")}
            >
              <Icon className="h-4 w-4 text-accent" /> <span className="flex-1 text-left">{label}</span> <span className="text-xs text-faint">{n}</span>
            </button>
          ))}
          <div className="mt-3 flex items-center justify-between px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-widest text-faint">
            Collections
            <button onClick={() => setNewCol("")} aria-label="New collection" className="hover:text-accent">
              <FolderPlus className="h-3.5 w-3.5" />
            </button>
          </div>
          {newCol !== null && (
            <form onSubmit={createCollection} className="px-1 pb-2">
              <input autoFocus value={newCol} onChange={(e) => setNewCol(e.target.value)} onBlur={() => !newCol && setNewCol(null)} maxLength={40} placeholder="Collection name" className="field h-8 text-sm" />
            </form>
          )}
          {(cols.data || []).map((c) => (
            <div key={c.id} className={cx("group flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm", filter === `col:${c.id}` ? "bg-accent/14 text-fg" : "text-muted hover:bg-surface-hover hover:text-fg")}>
              <Folder className="h-4 w-4 text-accent-2" />
              <button className="flex-1 truncate text-left" onClick={() => setFilter(`col:${c.id}`)}>
                {c.name}
              </button>
              <span className="text-xs text-faint group-hover:hidden">{games.data?.filter((g) => g.collectionIds.includes(c.id)).length ?? 0}</span>
              <button onClick={() => deleteCollection(c)} className="hidden text-faint hover:text-danger group-hover:block" aria-label={`Delete collection ${c.name}`}>
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {cols.data?.length === 0 && newCol === null && <p className="px-3 py-2 text-xs text-faint">Group games into custom collections.</p>}
        </Card>

        <div>
          {/* Toolbar */}
          <div className="mb-4 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your library" className="field pl-9" aria-label="Search library" />
            </div>
            <Select value={cat} onChange={(e) => setCat(e.target.value)} options={[{ value: "all", label: "All categories" }, ...usedCats.map((c) => ({ value: c, label: c }))]} aria-label="Category" className="sm:w-44" />
            <Select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              options={[
                { value: "title", label: "Sort: Title" },
                { value: "recent", label: "Sort: Last played" },
                { value: "added", label: "Sort: Recently added" },
                { value: "plays", label: "Sort: Most launched" },
              ]}
              aria-label="Sort"
              className="sm:w-48"
            />
            <div className="flex rounded-xl border border-line p-0.5">
              <Button variant={view === "grid" ? "secondary" : "ghost"} size="icon" onClick={() => setView("grid")} aria-label="Grid view">
                <LayoutGrid className="h-4 w-4" />
              </Button>
              <Button variant={view === "list" ? "secondary" : "ghost"} size="icon" onClick={() => setView("list")} aria-label="List view">
                <List className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {games.error && <ErrorState message={games.error} onRetry={() => games.reload()} />}
          {games.loading ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-52" />
              ))}
            </div>
          ) : list.length === 0 ? (
            <EmptyState
              icon={<Library className="h-6 w-6" />}
              title={games.data?.length ? "No games match your filters" : "Your library is empty"}
              description={games.data?.length ? "Try a different search or filter." : "Add games manually, or find something new in Discover and add it from there."}
              action={!games.data?.length && <Button onClick={() => setEditing("new")}><Plus className="h-4 w-4" /> Add your first game</Button>}
            />
          ) : view === "grid" ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
              {list.map((g) => {
                const S = STATUS_META[g.installStatus];
                return (
                  <Card key={g.id} hover className="group relative overflow-hidden">
                    <div className="relative">
                      <GameCover src={g.coverUrl} title={g.title} />
                      <button
                        onClick={() => patch(g, { favorite: !g.favorite })}
                        className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-black/55 backdrop-blur"
                        aria-label={g.favorite ? "Remove from favorites" : "Add to favorites"}
                        aria-pressed={g.favorite}
                      >
                        <Heart className={cx("h-4 w-4", g.favorite ? "fill-danger text-danger" : "text-white")} />
                      </button>
                      <button onClick={() => play(g)} className="absolute inset-0 grid place-items-center bg-black/45 opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100" aria-label={`Play ${g.title}`}>
                        <span className="btn-glow grid h-14 w-14 place-items-center rounded-full">
                          <Play className="h-6 w-6 fill-white text-white" />
                        </span>
                      </button>
                    </div>
                    <div className="p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate font-semibold">{g.title}</h3>
                          <p className="text-xs text-faint">
                            {g.category} · {g.lastPlayed ? `played ${timeAgo(g.lastPlayed)}` : "never played"}
                          </p>
                        </div>
                        <GameMenu g={g} open={menu === g.id} setOpen={(o) => setMenu(o ? g.id : null)} cols={cols.data || []} onEdit={() => setEditing(g)} onRemove={() => remove(g)} onToggleCol={(c) => toggleCollection(g, c)} onStatus={(s) => patch(g, { installStatus: s })} />
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <Badge tone={S.tone}>
                          <S.icon className="h-3 w-3" /> {S.label}
                        </Badge>
                        <Button size="sm" onClick={() => play(g)}>
                          <Play className="h-3.5 w-3.5 fill-current" /> Play
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card className="divide-y divide-line">
              {list.map((g) => {
                const S = STATUS_META[g.installStatus];
                return (
                  <div key={g.id} className="flex items-center gap-4 p-3">
                    <GameCover src={g.coverUrl} title={g.title} className="w-28 shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="truncate font-semibold">{g.title}</h3>
                        {g.favorite && <Heart className="h-3.5 w-3.5 fill-danger text-danger" />}
                      </div>
                      <p className="truncate text-xs text-muted">{g.description || g.category}</p>
                      <p className="text-[11px] text-faint">
                        {g.playCount} launches · {g.lastPlayed ? timeAgo(g.lastPlayed) : "never played"}
                      </p>
                    </div>
                    <Badge tone={S.tone} className="hidden md:inline-flex">
                      {S.label}
                    </Badge>
                    <Button size="sm" onClick={() => play(g)}>
                      <Play className="h-3.5 w-3.5 fill-current" /> Play
                    </Button>
                    <GameMenu g={g} open={menu === g.id} setOpen={(o) => setMenu(o ? g.id : null)} cols={cols.data || []} onEdit={() => setEditing(g)} onRemove={() => remove(g)} onToggleCol={(c) => toggleCollection(g, c)} onStatus={(s) => patch(g, { installStatus: s })} />
                  </div>
                );
              })}
            </Card>
          )}
        </div>
      </div>

      <GameEditor
        game={editing}
        onClose={() => setEditing(null)}
        onSaved={(g, isNew) => {
          games.setData((cur) => (isNew ? [...(cur || []), g] : cur?.map((x) => (x.id === g.id ? { ...g, collectionIds: x.collectionIds } : x)) || cur));
          setEditing(null);
          toast("success", isNew ? `${g.title} added to your library` : "Game updated");
        }}
      />
    </div>
  );
}

function GameMenu({
  g,
  open,
  setOpen,
  cols,
  onEdit,
  onRemove,
  onToggleCol,
  onStatus,
}: {
  g: Game;
  open: boolean;
  setOpen: (o: boolean) => void;
  cols: Collection[];
  onEdit: () => void;
  onRemove: () => void;
  onToggleCol: (id: string) => void;
  onStatus: (s: Game["installStatus"]) => void;
}) {
  return (
    <div className="relative" onClick={(e) => e.stopPropagation()}>
      <Button variant="ghost" size="icon" onClick={() => setOpen(!open)} aria-label={`More actions for ${g.title}`} aria-expanded={open}>
        <MoreVertical className="h-4 w-4" />
      </Button>
      {open && (
        <div className="glass absolute right-0 top-10 z-30 w-56 rounded-xl bg-surface-solid/95 p-1.5 text-sm animate-fade-up">
          <button onClick={onEdit} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 hover:bg-surface-hover">
            <Pencil className="h-4 w-4" /> Edit details
          </button>
          <div className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-widest text-faint">Install status</div>
          {(Object.keys(STATUS_META) as Game["installStatus"][]).map((s) => (
            <button key={s} onClick={() => onStatus(s)} className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 hover:bg-surface-hover">
              <span className={cx("h-2 w-2 rounded-full", g.installStatus === s ? "bg-accent" : "bg-surface-hover")} /> {STATUS_META[s].label}
            </button>
          ))}
          {cols.length > 0 && (
            <>
              <div className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-widest text-faint">Collections</div>
              {cols.map((c) => (
                <button key={c.id} onClick={() => onToggleCol(c.id)} className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 hover:bg-surface-hover">
                  <input type="checkbox" readOnly checked={g.collectionIds.includes(c.id)} className="accent-[var(--accent)]" tabIndex={-1} /> {c.name}
                </button>
              ))}
            </>
          )}
          <div className="my-1 border-t border-line" />
          <button onClick={onRemove} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-danger hover:bg-danger/10">
            <Trash2 className="h-4 w-4" /> Remove from library
          </button>
        </div>
      )}
    </div>
  );
}

