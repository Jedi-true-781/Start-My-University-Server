import { route, json } from "@/lib/http";
import { db } from "@/lib/db";
import { CATALOG, findCatalog, catalogByTitle } from "@/lib/catalog";
import { aggregateNews } from "@/lib/steam";

/** scope=all → news across popular titles; scope=library → updates for games in your library. */
export const GET = route({}, async (req, { user }) => {
  const scope = req.nextUrl.searchParams.get("scope") === "library" ? "library" : "all";
  let appIds: number[];
  if (scope === "library") {
    const games = db.prepare("SELECT title, catalog_slug, launch_type, launch_target FROM games WHERE user_id = ?").all(user.id) as {
      title: string;
      catalog_slug: string | null;
      launch_type: string;
      launch_target: string;
    }[];
    const ids = new Set<number>();
    for (const g of games) {
      const c = (g.catalog_slug && findCatalog(g.catalog_slug)) || catalogByTitle(g.title);
      if (c?.steamAppId) ids.add(c.steamAppId);
      else if (g.launch_type === "steam" && /^\d+$/.test(g.launch_target)) ids.add(Number(g.launch_target));
    }
    appIds = [...ids].slice(0, 12);
  } else {
    appIds = CATALOG.filter((c) => c.steamAppId && c.multiplayer).slice(0, 10).map((c) => c.steamAppId!);
  }
  if (!appIds.length) return json({ items: [], available: true, scope });
  const { items, available } = await aggregateNews(appIds, scope === "library" ? 3 : 2);
  const filtered = scope === "library" ? items.filter((i) => i.isUpdate).concat(items.filter((i) => !i.isUpdate)) : items;
  return json({ items: filtered.slice(0, 20), available, scope });
});
