import "server-only";
import { CATALOG } from "./catalog";

/**
 * Keyless Steam endpoints (public store + news APIs), cached in memory.
 * If Steam is unreachable, callers receive `null` and show an honest
 * "live data unavailable" state rather than invented data.
 */
type CacheEntry = { at: number; value: unknown };
const g = globalThis as unknown as { __omenSteam?: Map<string, CacheEntry> };
const cache = (g.__omenSteam ??= new Map());

async function cachedFetch<T>(key: string, url: string, ttlMs: number): Promise<T | null> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.value as T;
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(6000),
      headers: { "User-Agent": "OMEN-AI/1.0", Accept: "application/json" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const value = (await res.json()) as T;
    cache.set(key, { at: Date.now(), value });
    return value;
  } catch (e) {
    if (hit) return hit.value as T; // serve stale on failure
    console.warn(`[omen] steam fetch failed (${key}):`, (e as Error).message);
    return null;
  }
}

export type NewsItem = {
  id: string;
  title: string;
  url: string;
  author: string;
  contents: string;
  feedLabel: string;
  date: number;
  appId: number;
  gameTitle: string;
  isUpdate: boolean;
};

function stripBb(s: string) {
  return s
    .replace(/\[\/?[^\]]+\]/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\{STEAM_CLAN_IMAGE\}\S*/g, "")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export async function newsForApp(appId: number, count = 5): Promise<NewsItem[] | null> {
  type R = {
    appnews?: {
      newsitems: {
        gid: string;
        title: string;
        url: string;
        author: string;
        contents: string;
        feedlabel: string;
        date: number;
        tags?: string[];
      }[];
    };
  };
  const data = await cachedFetch<R>(
    `news:${appId}:${count}`,
    `https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=${appId}&count=${count}&maxlength=400&format=json`,
    30 * 60_000,
  );
  if (!data?.appnews) return null;
  const title = CATALOG.find((c) => c.steamAppId === appId)?.title || `App ${appId}`;
  return data.appnews.newsitems.map((n) => ({
    id: n.gid,
    title: n.title,
    url: n.url,
    author: n.author,
    contents: stripBb(n.contents).slice(0, 280),
    feedLabel: n.feedlabel,
    date: n.date * 1000,
    appId,
    gameTitle: title,
    isUpdate: (n.tags || []).some((t) => /patchnotes|update/i.test(t)) || /patch|update|hotfix|v\d/i.test(n.title),
  }));
}

export async function aggregateNews(appIds: number[], perApp = 3): Promise<{ items: NewsItem[]; available: boolean }> {
  const results = await Promise.all(appIds.map((id) => newsForApp(id, perApp)));
  const available = results.some((r) => r !== null);
  const items = results
    .flatMap((r) => r || [])
    .sort((a, b) => b.date - a.date)
    .filter((n, i, arr) => arr.findIndex((x) => x.id === n.id) === i);
  return { items, available };
}

export type StoreItem = {
  appId: number;
  name: string;
  image: string;
  discounted: boolean;
  discountPercent: number;
  finalPrice: number | null;
  currency: string;
};

export async function featuredCategories(): Promise<{ topSellers: StoreItem[]; newReleases: StoreItem[] } | null> {
  type Raw = {
    id: number;
    name: string;
    large_capsule_image?: string;
    header_image?: string;
    discounted: boolean;
    discount_percent: number;
    final_price?: number;
    currency?: string;
  };
  type R = { top_sellers?: { items: Raw[] }; new_releases?: { items: Raw[] } };
  const data = await cachedFetch<R>("featured", "https://store.steampowered.com/api/featuredcategories?cc=us&l=en", 60 * 60_000);
  if (!data) return null;
  const map = (items: Raw[] = []) =>
    items
      .filter((i) => i.id && i.name)
      .map((i) => ({
        appId: i.id,
        name: i.name,
        image: i.header_image || i.large_capsule_image || "",
        discounted: i.discounted,
        discountPercent: i.discount_percent,
        finalPrice: typeof i.final_price === "number" ? i.final_price / 100 : null,
        currency: i.currency || "USD",
      }))
      .filter((i, idx, arr) => arr.findIndex((x) => x.appId === i.appId) === idx);
  return { topSellers: map(data.top_sellers?.items), newReleases: map(data.new_releases?.items) };
}

export type AppDetails = {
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

export async function appDetails(appId: number): Promise<AppDetails | null> {
  type R = Record<
    string,
    {
      success: boolean;
      data?: {
        name: string;
        short_description: string;
        developers?: string[];
        publishers?: string[];
        release_date?: { date: string; coming_soon: boolean };
        genres?: { description: string }[];
        metacritic?: { score: number; url: string };
        header_image: string;
        screenshots?: { path_thumbnail: string; path_full: string }[];
        is_free: boolean;
        price_overview?: { final_formatted: string };
        website?: string | null;
        platforms?: Record<string, boolean>;
      };
    }
  >;
  const data = await cachedFetch<R>(`app:${appId}`, `https://store.steampowered.com/api/appdetails?appids=${appId}&cc=us&l=en`, 6 * 60 * 60_000);
  const d = data?.[String(appId)];
  if (!d?.success || !d.data) return null;
  const x = d.data;
  return {
    name: x.name,
    shortDescription: stripBb(x.short_description || ""),
    developers: x.developers || [],
    publishers: x.publishers || [],
    releaseDate: x.release_date?.date || "",
    comingSoon: Boolean(x.release_date?.coming_soon),
    genres: (x.genres || []).map((g) => g.description),
    metacritic: x.metacritic ? { score: x.metacritic.score, url: x.metacritic.url } : null,
    headerImage: x.header_image,
    screenshots: (x.screenshots || []).slice(0, 6).map((s) => s.path_full),
    isFree: x.is_free,
    price: x.price_overview?.final_formatted || null,
    website: x.website || null,
    platforms: Object.entries(x.platforms || {})
      .filter(([, v]) => v)
      .map(([k]) => k),
  };
}
