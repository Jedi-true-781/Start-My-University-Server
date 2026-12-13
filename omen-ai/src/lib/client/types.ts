export type User = {
  id: string;
  email: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string | null;
  role: "user" | "admin";
  status: string;
  createdAt: number;
};

export type WidgetId = "quickLaunch" | "recentGames" | "favorites" | "recentServers" | "friendsOnline" | "recommended" | "downloads" | "news" | "updates";

export type Prefs = {
  theme: "dark" | "light";
  accent: "purple" | "blue" | "red" | "green" | "orange" | "pink";
  reduceMotion: boolean;
  highContrast: boolean;
  fontScale: number;
  language: "en" | "es" | "fr" | "de";
  sidebarCollapsed: boolean;
  widgets: { id: WidgetId; visible: boolean }[];
  ai: { defaultPersona: "standard" | "gaming" | "coding" | "creative" | "tech"; responseLength: "concise" | "balanced" | "detailed" };
  gaming: { favoriteGenres: string[]; autoRefreshServers: boolean; showPlaytime: boolean; companionUrl: string };
  privacy: { profileVisibility: "public" | "friends" | "private"; showActivity: boolean; showOnlineStatus: boolean; allowFriendRequests: boolean };
  notifications: {
    friendRequests: boolean;
    friendActivity: boolean;
    serverStatus: boolean;
    gameUpdates: boolean;
    downloads: boolean;
    community: boolean;
    ai: boolean;
    email: boolean;
  };
};

export type PublicUser = { id: string; username: string; displayName: string; avatarUrl: string | null; online: boolean; status: string; role: string };

export type Game = {
  id: string;
  title: string;
  description: string;
  category: string;
  coverUrl: string;
  catalogSlug: string | null;
  installStatus: "installed" | "not_installed" | "update_available";
  launchType: "none" | "steam" | "url" | "companion";
  launchTarget: string;
  launchArgs: string;
  favorite: boolean;
  lastPlayed: number | null;
  playCount: number;
  createdAt: number;
  collectionIds: string[];
};

export type Server = {
  id: string;
  name: string;
  address: string;
  adapter: string;
  detectedAdapter: string | null;
  favorite: boolean;
  lastJoined: number | null;
  icon: string | null;
  motd: string;
  online: boolean | null;
  players: number | null;
  maxPlayers: number | null;
  version: string | null;
  ping: number | null;
  error: string | null;
  lastChecked: number | null;
  createdAt: number;
};

export type Download = {
  id: string;
  url: string;
  filename: string;
  totalBytes: number | null;
  downloadedBytes: number;
  status: "queued" | "downloading" | "paused" | "completed" | "failed" | "canceled";
  resumable: boolean;
  speed: number;
  error: string | null;
  createdAt: number;
  completedAt: number | null;
};

export type Notification = { id: string; type: string; title: string; body: string; link: string; read: number; created_at: number };

export type NewsItem = { id: string; title: string; url: string; author: string; contents: string; feedLabel: string; date: number; appId: number; gameTitle: string; isUpdate: boolean };
