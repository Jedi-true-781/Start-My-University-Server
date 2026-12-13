import "server-only";
import { z } from "zod";
import { db } from "./db";

export const WIDGETS = [
  "quickLaunch",
  "recentGames",
  "favorites",
  "recentServers",
  "friendsOnline",
  "recommended",
  "downloads",
  "news",
  "updates",
] as const;

export const prefsSchema = z.object({
  theme: z.enum(["dark", "light"]).default("dark"),
  accent: z.enum(["purple", "blue", "red", "green", "orange", "pink"]).default("purple"),
  reduceMotion: z.boolean().default(false),
  highContrast: z.boolean().default(false),
  fontScale: z.number().min(0.85).max(1.3).default(1),
  language: z.enum(["en", "es", "fr", "de"]).default("en"),
  sidebarCollapsed: z.boolean().default(false),
  widgets: z
    .array(z.object({ id: z.enum(WIDGETS), visible: z.boolean() }))
    .default(WIDGETS.map((id) => ({ id, visible: true }))),
  ai: z
    .object({
      defaultPersona: z.enum(["standard", "gaming", "coding", "creative", "tech"]).default("standard"),
      responseLength: z.enum(["concise", "balanced", "detailed"]).default("balanced"),
    })
    .default({ defaultPersona: "standard", responseLength: "balanced" }),
  gaming: z
    .object({
      favoriteGenres: z.array(z.string().max(30)).max(12).default([]),
      autoRefreshServers: z.boolean().default(true),
      showPlaytime: z.boolean().default(true),
      companionUrl: z.string().max(200).default("http://127.0.0.1:47615"),
    })
    .default({ favoriteGenres: [], autoRefreshServers: true, showPlaytime: true, companionUrl: "http://127.0.0.1:47615" }),
  privacy: z
    .object({
      profileVisibility: z.enum(["public", "friends", "private"]).default("public"),
      showActivity: z.boolean().default(true),
      showOnlineStatus: z.boolean().default(true),
      allowFriendRequests: z.boolean().default(true),
    })
    .default({ profileVisibility: "public", showActivity: true, showOnlineStatus: true, allowFriendRequests: true }),
  notifications: z
    .object({
      friendRequests: z.boolean().default(true),
      friendActivity: z.boolean().default(true),
      serverStatus: z.boolean().default(true),
      gameUpdates: z.boolean().default(true),
      downloads: z.boolean().default(true),
      community: z.boolean().default(true),
      ai: z.boolean().default(true),
      email: z.boolean().default(false),
    })
    .default({
      friendRequests: true,
      friendActivity: true,
      serverStatus: true,
      gameUpdates: true,
      downloads: true,
      community: true,
      ai: true,
      email: false,
    }),
});

export type Prefs = z.infer<typeof prefsSchema>;

export function getPrefs(userId: string): Prefs {
  const row = db.prepare("SELECT data FROM preferences WHERE user_id = ?").get(userId) as { data: string } | undefined;
  let raw: unknown = {};
  try {
    raw = row ? JSON.parse(row.data) : {};
  } catch {}
  const parsed = prefsSchema.safeParse(raw);
  const prefs = parsed.success ? parsed.data : prefsSchema.parse({});
  // make sure newly-added widgets show up for existing users
  for (const id of WIDGETS) if (!prefs.widgets.some((w) => w.id === id)) prefs.widgets.push({ id, visible: true });
  return prefs;
}

export function savePrefs(userId: string, prefs: Prefs) {
  db.prepare(
    "INSERT INTO preferences (user_id, data) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data",
  ).run(userId, JSON.stringify(prefs));
}
