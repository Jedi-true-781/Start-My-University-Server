"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Compass, Flame, Gift, Search, Sparkles, TrendingUp, Users, Mountain, Tent, Castle, Map, Radio, ChevronRight } from "lucide-react";
import { Badge, Button, Card, EmptyState, ErrorState, PageHeader, Skeleton, cx, useLoad } from "@/components/ui";
import { GameCover } from "@/components/GameCover";
import { api } from "@/lib/client/api";
import { ALL_GENRES, DISCOVER_SECTIONS, coverFor, type CatalogGame } from "@/lib/catalog";

type StoreItem = { appId: number; name: string; image: string; discounted: boolean; discountPercent: number; finalPrice: number | null; currency: string };
type Data = { catalog: CatalogGame[]; live: { source: string; topSellers: StoreItem[]; newReleases: StoreItem[] } | null };

const SECTION_ICON: Record<string, typeof Flame> = { free: Gift, multiplayer: Users, sandbox: Mountain, survival: Tent, strategy: Castle, adventure: Map };

function CatalogCard({ g }: { g: CatalogGame }) {
  return (
    <Card hover className="group flex w-full flex-col overflow-hidden">
      <GameCover src={coverFor(g)} title={g.title} />
      <div className="flex flex-1 flex-col p-3.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold leading-tight">{g.title}</h3>
          {g.freeToPlay && <Badge tone="success">Free</Badge>}
        </div>
        <p className="mt-1 line-clamp-2 text-xs text-muted">{g.description}</p>
        <div className="mt-2 flex flex-wrap gap-1">
          {g.genres.slice(0, 3).map((ge) => (
            <Badge key={ge}>{ge}</Badge>
          ))}
        </div>
        <div className="mt-auto pt-3 text-[11px] text-faint">
          {g.developer} · {new Date(g.releaseDate + "T00:00:00").getFullYear()}
          {g.releaseNote && ` (${g.releaseNote})`}
        </div>
        <Link href={`/app/discover/${g.slug}`} className="mt-3">
          <Button size="sm" variant="secondary" className="w-full">
            View details
          </Button>
        </Link>
      </div>
    </Card>
  );
}

function StoreCard({ s }: { s: StoreItem }) {
  return (
    <Card hover className="group flex w-full flex-col overflow-hidden">
      <GameCover src={s.image} title={s.name} />
      <div className="flex flex-1 flex-col p-3.5">
        <h3 className="line-clamp-2 font-semibold leading-tight">{s.name}</h3>
        <div className="mt-2 flex items-center gap-2 text-xs">
          {s.discounted && <Badge tone="success">-{s.discountPercent}%</Badge>}
          <span className="text-muted">{s.finalPrice === null ? "" : s.finalPrice === 0 ? "Free" : `${s.finalPrice.toFixed(2)} ${s.currency}`}</span>
        </div>
        <Link href={`/app/discover/steam-${s.appId}`} className="mt-auto pt-3">
          <Button size="sm" variant="secondary" className="w-full">
            View details
          </Button>
        </Link>
      </div>
    </Card>
  );
}

function Row({ title, icon: Icon, children, note }: { title: string; icon: typeof Flame; children: React.ReactNode; note?: string }) {
  return (
    <section className="mb-9">
      <div className="mb-3 flex items-end justify-between gap-2">
        <h2 className="flex items-center gap-2 font-display text-base font-bold tracking-wider">
          <Icon className="h-4 w-4 text-accent" /> {title}
        </h2>
        {note && <span className="text-[11px] text-faint">{note}</span>}
      </div>
      <div className="-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-2 [&>*]:w-60 [&>*]:shrink-0 [&>*]:snap-start">{children}</div>
    </section>
  );
}

export default function DiscoverPage() {
  const { data, error, loading, reload } = useLoad(() => api<Data>("/api/discover"));
  const [q, setQ] = useState("");
  const [genre, setGenre] = useState<string | null>(null);
  const [free, setFree] = useState(false);
  const [mp, setMp] = useState(false);

  const filtering = Boolean(q || genre || free || mp);
  const results = useMemo(() => {
    let l = data?.catalog || [];
    if (q) l = l.filter((g) => `${g.title} ${g.developer} ${g.description} ${g.genres.join(" ")}`.toLowerCase().includes(q.toLowerCase()));
    if (genre) l = l.filter((g) => g.genres.includes(genre as CatalogGame["genres"][number]));
    if (free) l = l.filter((g) => g.freeToPlay);
    if (mp) l = l.filter((g) => g.multiplayer);
    return l;
  }, [data, q, genre, free, mp]);

  const catalog = data?.catalog || [];
  const newest = [...catalog].sort((a, b) => b.releaseDate.localeCompare(a.releaseDate)).slice(0, 10);
  const popular = catalog.filter((g) => ["minecraft", "fortnite", "counter-strike-2", "roblox", "league-of-legends", "dota-2", "apex-legends", "rocket-league", "terraria", "stardew-valley"].includes(g.slug));
  const featured = catalog.find((g) => g.slug === "valheim") || catalog[0];

  return (
    <div>
      <PageHeader title="Discover Games" subtitle="Curated picks plus live data from the Steam store" icon={<Compass className="h-5 w-5" />} />

      {/* Search + filters */}
      <div className="mb-6 space-y-3">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-faint" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search games, developers, genres…" className="field h-12 pl-12 text-base" aria-label="Search games" />
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setFree((v) => !v)} aria-pressed={free} className={cx("rounded-full border px-3 py-1 text-xs font-medium", free ? "border-success/50 bg-success/15 text-success" : "border-line text-muted hover:text-fg")}>
            Free to play
          </button>
          <button onClick={() => setMp((v) => !v)} aria-pressed={mp} className={cx("rounded-full border px-3 py-1 text-xs font-medium", mp ? "border-accent-2/50 bg-accent-2/15 text-accent-2" : "border-line text-muted hover:text-fg")}>
            Multiplayer
          </button>
          <span className="mx-1 w-px bg-line" />
          {ALL_GENRES.map((ge) => (
            <button key={ge} onClick={() => setGenre(genre === ge ? null : ge)} aria-pressed={genre === ge} className={cx("rounded-full border px-3 py-1 text-xs font-medium", genre === ge ? "border-accent/50 bg-accent/15 text-accent" : "border-line text-muted hover:text-fg")}>
              {ge}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={reload} />}
      {loading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-72" />
          ))}
        </div>
      ) : filtering ? (
        results.length ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {results.map((g) => (
              <CatalogCard key={g.slug} g={g} />
            ))}
          </div>
        ) : (
          <EmptyState icon={<Search className="h-6 w-6" />} title="No games found" description="Try another search term or clear the filters." action={<Button variant="secondary" onClick={() => (setQ(""), setGenre(null), setFree(false), setMp(false))}>Clear filters</Button>} />
        )
      ) : (
        <>
          {featured && (
            <Link href={`/app/discover/${featured.slug}`} className="group relative mb-9 block overflow-hidden rounded-3xl border border-line">
              <GameCover src={coverFor(featured)} title={featured.title} aspect="aspect-[21/8]" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/50 to-transparent" />
              <div className="absolute inset-y-0 left-0 flex max-w-xl flex-col justify-center p-6 sm:p-10">
                <Badge tone="accent" className="w-fit">
                  <Sparkles className="h-3 w-3" /> Featured
                </Badge>
                <h2 className="mt-3 font-display text-2xl font-black tracking-wider text-white sm:text-4xl">{featured.title}</h2>
                <p className="mt-2 hidden text-sm text-white/75 sm:block">{featured.description}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-white">
                  View details <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          )}

          {data?.live?.topSellers.length ? (
            <Row title="Trending now" icon={TrendingUp} note="Live · Steam top sellers">
              {data.live.topSellers.map((s) => (
                <StoreCard key={s.appId} s={s} />
              ))}
            </Row>
          ) : (
            <div className="mb-6 flex items-center gap-2 rounded-xl border border-line px-4 py-3 text-xs text-faint">
              <Radio className="h-4 w-4" /> Live trending data from the Steam store is unavailable from this server right now; showing curated picks.
            </div>
          )}
          <Row title="Popular" icon={Flame} note="Curated">
            {popular.map((g) => (
              <CatalogCard key={g.slug} g={g} />
            ))}
          </Row>
          {data?.live?.newReleases.length ? (
            <Row title="New releases" icon={Sparkles} note="Live · Steam">
              {data.live.newReleases.map((s) => (
                <StoreCard key={s.appId} s={s} />
              ))}
            </Row>
          ) : (
            <Row title="Recent releases" icon={Sparkles} note="Curated, newest first">
              {newest.map((g) => (
                <CatalogCard key={g.slug} g={g} />
              ))}
            </Row>
          )}
          {DISCOVER_SECTIONS.map((s) => (
            <Row key={s.id} title={s.label} icon={SECTION_ICON[s.id] || Compass}>
              {catalog.filter(s.filter).map((g) => (
                <CatalogCard key={g.slug} g={g} />
              ))}
            </Row>
          ))}
        </>
      )}
    </div>
  );
}
