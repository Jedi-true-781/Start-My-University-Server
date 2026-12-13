import { route, json, HttpError } from "@/lib/http";
import { findCatalog } from "@/lib/catalog";
import { appDetails, newsForApp } from "@/lib/steam";

export const GET = route<{ slug: string }>({}, async (_req, { params }) => {
  const steamId = params.slug.startsWith("steam-") ? Number(params.slug.slice(6)) : null;
  const game = steamId ? null : findCatalog(params.slug);
  if (!game && !steamId) throw new HttpError(404, "Game not found");
  const appId = game?.steamAppId ?? steamId;
  const [details, news] = appId ? await Promise.all([appDetails(appId), newsForApp(appId, 4)]) : [null, null];
  if (!game && !details) throw new HttpError(502, "Live store data for this game is unavailable right now.");
  return json({ game, details, news: news || [] });
});
