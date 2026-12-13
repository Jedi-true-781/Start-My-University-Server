import type { Prefs } from "./types";

/** UI string translations (navigation and common labels). Content from users/AI is not translated. */
const STRINGS = {
  en: { home: "Home", ai: "OMEN AI", library: "Game Library", discover: "Discover Games", multiplayer: "Multiplayer", servers: "Servers", community: "Community", friends: "Friends", downloads: "Downloads", settings: "Settings", moderation: "Moderation", notifications: "Notifications", signOut: "Sign out", collapse: "Collapse", markAllRead: "Mark all read", noNotifications: "You're all caught up", welcome: "Welcome back" },
  es: { home: "Inicio", ai: "OMEN AI", library: "Biblioteca", discover: "Descubrir juegos", multiplayer: "Multijugador", servers: "Servidores", community: "Comunidad", friends: "Amigos", downloads: "Descargas", settings: "Ajustes", moderation: "Moderación", notifications: "Notificaciones", signOut: "Cerrar sesión", collapse: "Contraer", markAllRead: "Marcar todo leído", noNotifications: "Estás al día", welcome: "Bienvenido de nuevo" },
  fr: { home: "Accueil", ai: "OMEN AI", library: "Bibliothèque", discover: "Découvrir", multiplayer: "Multijoueur", servers: "Serveurs", community: "Communauté", friends: "Amis", downloads: "Téléchargements", settings: "Paramètres", moderation: "Modération", notifications: "Notifications", signOut: "Se déconnecter", collapse: "Réduire", markAllRead: "Tout marquer lu", noNotifications: "Vous êtes à jour", welcome: "Bon retour" },
  de: { home: "Start", ai: "OMEN AI", library: "Spielebibliothek", discover: "Spiele entdecken", multiplayer: "Mehrspieler", servers: "Server", community: "Community", friends: "Freunde", downloads: "Downloads", settings: "Einstellungen", moderation: "Moderation", notifications: "Benachrichtigungen", signOut: "Abmelden", collapse: "Einklappen", markAllRead: "Alle gelesen", noNotifications: "Alles erledigt", welcome: "Willkommen zurück" },
} as const;

export type StringKey = keyof (typeof STRINGS)["en"];
export const t = (lang: Prefs["language"], key: StringKey) => STRINGS[lang]?.[key] ?? STRINGS.en[key];
