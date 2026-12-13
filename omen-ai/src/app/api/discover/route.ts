import { route, json } from "@/lib/http";
import { CATALOG } from "@/lib/catalog";
import { featuredCategories } from "@/lib/steam";

export const GET = route({}, async () => {
  const live = await featuredCategories();
  return json({
    catalog: CATALOG,
    live: live
      ? { source: "Steam Store", topSellers: live.topSellers.slice(0, 12), newReleases: live.newReleases.slice(0, 12) }
      : null,
  });
});
