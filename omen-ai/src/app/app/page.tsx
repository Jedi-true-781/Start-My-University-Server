"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  Bot,
  Compass,
  Download,
  Eye,
  EyeOff,
  Gamepad2,
  Heart,
  History,
  LayoutGrid,
  Newspaper,
  Play,
  Rocket,
  Server,
  Signal,
  Sparkles,
  Users,
  Wrench,
} from "lucide-react";
import { useApp } from "@/components/app/AppContext";
import { Avatar, Badge, Button, Card, EmptyState, ErrorState, Skeleton, cx, useLoad, useToast } from "@/components/ui";
import { GameCover } from "@/components/GameCover";
import { api, fmtBytes, timeAgo } from "@/lib/client/api";
import { launchGame } from "@/lib/client/launcher";
import type { Download as DL, Game, NewsItem, PublicUser, Server as Srv, WidgetId } from "@/lib/client/types";
import type { CatalogGame } from "@/lib/catalog";
import { coverFor } from "@/lib/catalog";

type Dash = {
  recentGames: Game[];
  favorites: Game[];
  quickLaunch: Game[];
  recentServers: Srv[];
  friendsOnline: PublicUser[];
  friendsTotal: number;
  downloads: DL[];
  recommended: CatalogGame[];
  stats: { games: number; servers: number; friends: number };
};

const WIDGET_META: Record<WidgetId, { title: string; icon: typeof Play; wide?: boolean }> = {
  quickLaunch: { title: "Quick Launch", icon: Rocket, wide: true },
  recentGames: { title: "Recently Played", icon: History, wide: true },
  favorites: { title: "Favorite Games", icon: Heart, wide: true },
  recentServers: { title: "Recently Joined Servers", icon: Server },
  friendsOnline: { title: "Friends Online", icon: Users },
  recommended: { title: "Recommended For You", icon: Sparkles, wide: true },
  downloads: { title: "Download Progress", icon: Download },
  news: { title: "Gaming News", icon: Newspaper },
  updates: { title: "Game Updates", icon: Wrench },
};

export default function Dashboard() {
  const { user, prefs, updatePrefs, on, t } = useApp();
  const toast = useToast();
  const dash = useLoad(() => api<Dash>("/api/dashboard"));
  const news = useLoad(() => api<{ items: NewsItem[]; available: boolean }>("/api/news?scope=all"));
  const updates = useLoad(() => api<{ items: NewsItem[]; available: boolean }>("/api/news?scope=library"));
  const [customizing, setCustomizing] = useState(false);

  useEffect(
    () =>
      on("download", (d) => {
        const dl = d as DL;
        dash.setData((cur) => {
          if (!cur) return cur;
          const active = ["downloading", "paused", "queued"].includes(dl.status);
          const others = cur.downloads.filter((x) => x.id !== dl.id);
          return { ...cur, downloads: active ? [dl, ...others] : others };
        });
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [on, dash.setData],
  );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => on("presence", () => dash.reload(true)), [on, dash.reload]);

  async function play(g: Game) {
    const r = await launchGame(g, prefs.gaming.companionUrl);
    toast(r.ok ? "success" : "error", r.message);
    if (r.ok) api(`/api/games/${g.id}/played`, { method: "POST" }).then(() => dash.reload(true));
  }

  const widgets = prefs.widgets;
  const move = (i: number, d: -1 | 1) => {
    const next = [...widgets];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    updatePrefs({ widgets: next });
  };
  const toggle = (id: WidgetId) => updatePrefs({ widgets: widgets.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w)) });

  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const d = dash.data;

  function renderWidget(id: WidgetId): ReactNode {
    if (dash.loading && !d) return <Skeleton className="h-32" />;
    if (!d) return null;
    switch (id) {
      case "quickLaunch":
        return d.quickLaunch.length ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {d.quickLaunch.map((g) => (
              <button key={g.id} onClick={() => play(g)} className="group relative overflow-hidden rounded-xl border border-line text-left glass-hover">
                <GameCover src={g.coverUrl} title={g.title} />
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                  <span className="btn-glow grid h-12 w-12 place-items-center rounded-full">
                    <Play className="h-5 w-5 fill-white text-white" />
                  </span>
                </div>
                <div className="truncate px-3 py-2 text-sm font-semibold">{g.title}</div>
              </button>
            ))}
          </div>
        ) : (
          <MiniEmpty text="Play or favorite games in your library to pin them here." href="/app/library" cta="Open library" />
        );
      case "recentGames":
      case "favorites": {
        const list = id === "recentGames" ? d.recentGames : d.favorites;
        return list.length ? (
          <div className="flex gap-3 overflow-x-auto pb-1">
            {list.map((g) => (
              <div key={g.id} className="group w-44 shrink-0 overflow-hidden rounded-xl border border-line glass-hover">
                <GameCover src={g.coverUrl} title={g.title} />
                <div className="flex items-center justify-between gap-2 p-2.5">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{g.title}</div>
                    <div className="text-[11px] text-faint">{g.lastPlayed ? timeAgo(g.lastPlayed) : g.category}</div>
                  </div>
                  <Button size="icon" variant="secondary" onClick={() => play(g)} aria-label={`Play ${g.title}`}>
                    <Play className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <MiniEmpty
            text={id === "recentGames" ? "Games you launch from OMEN will appear here." : "Tap the heart on any game to add it to favorites."}
            href="/app/library"
            cta="Go to library"
          />
        );
      }
      case "recentServers":
        return d.recentServers.length ? (
          <div className="space-y-1.5">
            {d.recentServers.map((s) => (
              <Link key={s.id} href="/app/servers" className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-surface-hover">
                {s.icon ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.icon} alt="" className="h-9 w-9 rounded-lg [image-rendering:pixelated]" />
                ) : (
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-accent/12 text-accent">
                    <Server className="h-4 w-4" />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium">{s.name}</div>
                  <div className="truncate text-xs text-faint">{s.address}</div>
                </div>
                <div className="text-right text-xs">
                  <div className={s.online ? "text-success" : "text-danger"}>{s.online ? `${s.players ?? "?"}/${s.maxPlayers ?? "?"}` : "Offline"}</div>
                  {s.ping !== null && (
                    <div className="text-faint">
                      <Signal className="inline h-3 w-3" /> {s.ping}ms
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <MiniEmpty text="Servers you join appear here." href="/app/servers" cta="Browse servers" />
        );
      case "friendsOnline":
        return d.friendsOnline.length ? (
          <div className="space-y-1">
            {d.friendsOnline.map((f) => (
              <Link key={f.id} href={`/app/u/${f.username}`} className="flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-surface-hover">
                <Avatar src={f.avatarUrl} name={f.displayName} size={32} online />
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{f.displayName}</div>
                  <div className="text-xs capitalize text-faint">{f.status === "dnd" ? "Do not disturb" : f.status}</div>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <MiniEmpty text={d.friendsTotal ? "None of your friends are online right now." : "Add friends to see who's online."} href="/app/friends" cta="Friends" />
        );
      case "recommended":
        return (
          <div className="flex gap-3 overflow-x-auto pb-1">
            {d.recommended.map((g) => (
              <Link key={g.slug} href={`/app/discover/${g.slug}`} className="group w-48 shrink-0 overflow-hidden rounded-xl border border-line glass-hover">
                <GameCover src={coverFor(g)} title={g.title} />
                <div className="p-2.5">
                  <div className="truncate text-sm font-semibold">{g.title}</div>
                  <div className="truncate text-[11px] text-faint">{g.genres.join(" · ")}</div>
                </div>
              </Link>
            ))}
          </div>
        );
      case "downloads":
        return d.downloads.length ? (
          <div className="space-y-3">
            {d.downloads.map((x) => {
              const pct = x.totalBytes ? Math.min(100, (x.downloadedBytes / x.totalBytes) * 100) : null;
              return (
                <div key={x.id}>
                  <div className="flex justify-between text-xs">
                    <span className="truncate font-medium">{x.filename}</span>
                    <span className="text-faint">{x.status === "downloading" ? `${fmtBytes(x.speed)}/s` : x.status}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-hover">
                    <div className="h-full rounded-full btn-glow transition-all" style={{ width: `${pct ?? 30}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <MiniEmpty text="No active downloads." href="/app/downloads" cta="Downloads" />
        );
      case "news":
      case "updates": {
        const src = id === "news" ? news : updates;
        if (src.loading) return <Skeleton className="h-28" />;
        if (src.error) return <ErrorState message={src.error} onRetry={() => src.reload()} />;
        if (!src.data?.available)
          return <p className="text-sm text-muted">Live news feed is unavailable right now (the Steam news API couldn&apos;t be reached from this server).</p>;
        if (!src.data.items.length)
          return (
            <MiniEmpty
              text={id === "updates" ? "Add Steam games (or games from Discover) to your library to track their updates." : "No news yet."}
              href="/app/discover"
              cta="Discover"
            />
          );
        return (
          <div className="space-y-2">
            {src.data.items.slice(0, 5).map((n) => (
              <a key={n.id} href={n.url} target="_blank" rel="noopener noreferrer" className="block rounded-xl px-2 py-2 hover:bg-surface-hover">
                <div className="flex items-center gap-2 text-[11px] text-faint">
                  <span className="font-semibold text-accent">{n.gameTitle}</span> · {timeAgo(n.date)}
                  {n.isUpdate && <Badge tone="blue">Update</Badge>}
                </div>
                <div className="line-clamp-2 text-sm font-medium">{n.title}</div>
              </a>
            ))}
          </div>
        );
      }
    }
  }

  return (
    <div>
      {/* Hero */}
      <div className="glass relative mb-6 overflow-hidden rounded-3xl p-6 sm:p-8">
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-accent/25 blur-3xl" />
        <div className="absolute -bottom-24 right-40 h-56 w-56 rounded-full bg-accent-2/20 blur-3xl" />
        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm text-muted">{greet},</p>
            <h1 className="font-display text-2xl font-bold tracking-wider sm:text-3xl">
              {user.displayName}
              <span className="text-gradient">.</span>
            </h1>
            <p className="mt-1 text-sm text-muted">{t("welcome")} to your command center.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href="/app/ai">
                <Button>
                  <Bot className="h-4 w-4" /> Ask OMEN AI
                </Button>
              </Link>
              <Link href="/app/discover">
                <Button variant="secondary">
                  <Compass className="h-4 w-4" /> Discover games
                </Button>
              </Link>
              <Button variant="ghost" onClick={() => setCustomizing((c) => !c)} aria-pressed={customizing}>
                <LayoutGrid className="h-4 w-4" /> {customizing ? "Done" : "Customize"}
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Games", value: d?.stats.games, icon: Gamepad2, href: "/app/library" },
              { label: "Servers", value: d?.stats.servers, icon: Server, href: "/app/servers" },
              { label: "Friends", value: d?.stats.friends, icon: Users, href: "/app/friends" },
            ].map((s) => (
              <Link key={s.label} href={s.href} className="rounded-2xl border border-line bg-black/20 px-5 py-4 text-center hover:border-accent/40">
                <s.icon className="mx-auto mb-1 h-4 w-4 text-accent" />
                <div className="font-display text-2xl font-bold">{s.value ?? "–"}</div>
                <div className="text-xs text-muted">{s.label}</div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {dash.error && <ErrorState message={dash.error} onRetry={() => dash.reload()} />}

      {customizing && (
        <Card className="mb-6 p-4">
          <h2 className="mb-3 text-sm font-semibold">Customize dashboard widgets</h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {widgets.map((w, i) => {
              const M = WIDGET_META[w.id];
              return (
                <div key={w.id} className={cx("flex items-center gap-2 rounded-xl border border-line px-3 py-2", !w.visible && "opacity-50")}>
                  <M.icon className="h-4 w-4 text-accent" />
                  <span className="flex-1 text-sm">{M.title}</span>
                  <Button size="icon" variant="ghost" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => move(i, 1)} disabled={i === widgets.length - 1} aria-label="Move down">
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => toggle(w.id)} aria-label={w.visible ? "Hide widget" : "Show widget"}>
                    {w.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        {widgets
          .filter((w) => w.visible)
          .map((w) => {
            const M = WIDGET_META[w.id];
            return (
              <Card key={w.id} className={cx("p-5", M.wide && "lg:col-span-2")}>
                <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold tracking-wide">
                  <M.icon className="h-4 w-4 text-accent" /> {M.title}
                </h2>
                {renderWidget(w.id)}
              </Card>
            );
          })}
      </div>
      {widgets.every((w) => !w.visible) && (
        <EmptyState icon={<LayoutGrid />} title="All widgets are hidden" description="Use Customize to bring some back." />
      )}
    </div>
  );
}

function MiniEmpty({ text, href, cta }: { text: string; href: string; cta: string }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed border-line p-4 text-sm text-muted">
      {text}
      <Link href={href}>
        <Button size="sm" variant="secondary">
          {cta}
        </Button>
      </Link>
    </div>
  );
}
