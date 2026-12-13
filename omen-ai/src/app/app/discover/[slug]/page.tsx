"use client";

import Link from "next/link";
import { use, useMemo, useState } from "react";
import { ArrowLeft, Calendar, Check, ExternalLink, Gamepad2, Globe, Newspaper, Plus, Star, Users, Building2 } from "lucide-react";
import { Badge, Button, Card, ErrorState, Skeleton, useLoad, useToast } from "@/components/ui";
import { GameCover } from "@/components/GameCover";
import { GameEditor } from "@/components/GameEditor";
import { api, timeAgo } from "@/lib/client/api";
import { coverFor, type CatalogGame } from "@/lib/catalog";
import type { Game, NewsItem } from "@/lib/client/types";

type Details = {
  name: string;
  shortDescription: string;
  developers: string[];
  publishers: string[];
  releaseDate: string;
  comingSoon: boolean;
  genres: string[];
  metacritic: { score: number; url: string } | null;
  headerImage: string;
  screenshots: string[];
  isFree: boolean;
  price: string | null;
  website: string | null;
  platforms: string[];
};

export default function GameDetails({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const toast = useToast();
  const { data, error, loading, reload } = useLoad(() => api<{ game: CatalogGame | null; details: Details | null; news: NewsItem[] }>(`/api/discover/${slug}`), [slug]);
  const lib = useLoad(() => api<{ games: Game[] }>("/api/games").then((r) => r.games));
  const [adding, setAdding] = useState(false);
  const [shot, setShot] = useState<string | null>(null);

  const g = data?.game;
  const d = data?.details;
  const title = g?.title || d?.name || "";
  const owned = lib.data?.some((x) => x.title.toLowerCase() === title.toLowerCase());
  const steamId = g?.steamAppId ?? (slug.startsWith("steam-") ? Number(slug.slice(6)) : undefined);

  const preset = useMemo(
    () => ({
      title,
      description: g?.description || d?.shortDescription || "",
      category: g?.genres[0] || d?.genres[0] || "Other",
      coverUrl: g ? coverFor(g) : d?.headerImage || "",
      catalogSlug: g?.slug ?? null,
      launchType: (steamId ? "steam" : g?.website ? "url" : "none") as Game["launchType"],
      launchTarget: steamId ? String(steamId) : g?.website || "",
    }),
    [title, g, d, steamId],
  );

  if (loading) return <Skeleton className="h-96" />;
  if (error || !data) return <ErrorState message={error || "Not found"} onRetry={reload} />;

  return (
    <div>
      <Link href="/app/discover" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
        <ArrowLeft className="h-4 w-4" /> Discover
      </Link>
      <div className="relative mb-6 overflow-hidden rounded-3xl border border-line">
        <GameCover src={shot || (g ? coverFor(g) : d?.headerImage)} title={title} aspect="aspect-[21/9]" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 flex flex-col gap-4 p-6 sm:flex-row sm:items-end sm:justify-between sm:p-8">
          <div>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {(g?.genres || d?.genres || []).map((ge) => (
                <Badge key={ge} tone="accent">
                  {ge}
                </Badge>
              ))}
              {(g?.freeToPlay || d?.isFree) && <Badge tone="success">Free to play</Badge>}
            </div>
            <h1 className="font-display text-3xl font-black tracking-wider text-white sm:text-4xl">{title}</h1>
          </div>
          <div className="flex gap-2">
            {owned ? (
              <Link href="/app/library">
                <Button variant="secondary">
                  <Check className="h-4 w-4 text-success" /> In your library
                </Button>
              </Link>
            ) : (
              <Button onClick={() => setAdding(true)}>
                <Plus className="h-4 w-4" /> Add to library
              </Button>
            )}
            {steamId && (
              <a href={`https://store.steampowered.com/app/${steamId}`} target="_blank" rel="noopener noreferrer">
                <Button variant="secondary">
                  Steam <ExternalLink className="h-3.5 w-3.5" />
                </Button>
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="mb-2 font-semibold">About</h2>
            <p className="text-sm leading-relaxed text-muted">{g?.description || d?.shortDescription}</p>
            {g && d?.shortDescription && d.shortDescription !== g.description && <p className="mt-3 text-sm leading-relaxed text-muted">{d.shortDescription}</p>}
          </Card>
          {!!d?.screenshots.length && (
            <Card className="p-6">
              <h2 className="mb-3 font-semibold">Screenshots</h2>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                {d.screenshots.map((s) => (
                  <button key={s} onClick={() => setShot(s)} className="overflow-hidden rounded-xl border border-line hover:border-accent/50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s} alt={`${title} screenshot`} loading="lazy" className="aspect-video w-full object-cover" />
                  </button>
                ))}
              </div>
            </Card>
          )}
          <Card className="p-6">
            <h2 className="mb-3 flex items-center gap-2 font-semibold">
              <Newspaper className="h-4 w-4 text-accent" /> Latest news & updates
            </h2>
            {data.news.length ? (
              <div className="space-y-1">
                {data.news.map((n) => (
                  <a key={n.id} href={n.url} target="_blank" rel="noopener noreferrer" className="block rounded-xl p-3 hover:bg-surface-hover">
                    <div className="flex items-center gap-2 text-[11px] text-faint">
                      {timeAgo(n.date)} · {n.feedLabel} {n.isUpdate && <Badge tone="blue">Update</Badge>}
                    </div>
                    <div className="font-medium">{n.title}</div>
                    <p className="line-clamp-2 text-xs text-muted">{n.contents}</p>
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted">{steamId ? "No news available right now (the Steam news feed may be unreachable)." : "News is available for games on Steam."}</p>
            )}
          </Card>
        </div>
        <Card className="h-fit space-y-4 p-6 text-sm">
          <Info icon={Building2} label="Developer" value={g?.developer || d?.developers.join(", ") || "—"} />
          {!!d?.publishers.length && <Info icon={Building2} label="Publisher" value={d.publishers.join(", ")} />}
          <Info
            icon={Calendar}
            label="Release date"
            value={g ? new Date(g.releaseDate + "T00:00:00").toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }) + (g.releaseNote ? ` (${g.releaseNote})` : "") : d?.releaseDate || "—"}
          />
          {g && <Info icon={Users} label="Multiplayer" value={g.multiplayer ? "Yes" : "Single-player"} />}
          {!!d?.platforms.length && <Info icon={Gamepad2} label="Platforms" value={d.platforms.map((p) => p[0].toUpperCase() + p.slice(1)).join(", ")} />}
          {d?.price && <Info icon={Star} label="Price" value={d.price} />}
          <div>
            <div className="label">Rating</div>
            {d?.metacritic ? (
              <a href={d.metacritic.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2">
                <span className={`grid h-10 w-10 place-items-center rounded-lg font-bold text-white ${d.metacritic.score >= 75 ? "bg-success" : d.metacritic.score >= 50 ? "bg-warning" : "bg-danger"}`}>{d.metacritic.score}</span>
                <span className="text-xs text-muted">Metacritic</span>
              </a>
            ) : (
              <span className="text-xs text-faint">No reliable rating available</span>
            )}
          </div>
          {(g?.website || d?.website) && (
            <a href={(g?.website || d?.website)!} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-accent hover:underline">
              <Globe className="h-4 w-4" /> Official website
            </a>
          )}
          {g?.serverAdapter && (
            <Link href="/app/servers" className="block">
              <Button variant="outline" size="sm" className="w-full">
                Browse {title} servers
              </Button>
            </Link>
          )}
        </Card>
      </div>

      <GameEditor
        game={adding ? "new" : null}
        preset={preset}
        onClose={() => setAdding(false)}
        onSaved={(game) => {
          setAdding(false);
          lib.setData((cur) => [...(cur || []), game]);
          toast("success", `${game.title} added to your library`);
        }}
      />
    </div>
  );
}

function Info({ icon: Icon, label, value }: { icon: typeof Star; label: string; value: string }) {
  return (
    <div>
      <div className="label flex items-center gap-1.5">
        <Icon className="h-3.5 w-3.5" /> {label}
      </div>
      <div className="text-fg">{value}</div>
    </div>
  );
}
