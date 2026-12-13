"use client";

import type { Game } from "./types";

/**
 * Browsers cannot run desktop executables. OMEN launches games through:
 *  - steam://  protocol links (handled by the Steam client if installed)
 *  - web URLs / custom protocol URLs (e.g. a browser game, epic://, roblox://)
 *  - the OMEN desktop companion — a tiny local service that runs executables
 *    on your PC after you pair it with a token (see /companion in the repo).
 */

const TOKEN_KEY = "omen.companionToken";
export const getCompanionToken = () => (typeof window === "undefined" ? "" : localStorage.getItem(TOKEN_KEY) || "");
export const setCompanionToken = (t: string) => localStorage.setItem(TOKEN_KEY, t.trim());

export type CompanionStatus = { ok: true; version: string; platform: string } | { ok: false; reason: string };

export async function companionStatus(baseUrl: string): Promise<CompanionStatus> {
  try {
    const res = await fetch(`${baseUrl.replace(/\/$/, "")}/status`, {
      headers: { Authorization: `Bearer ${getCompanionToken()}` },
      signal: AbortSignal.timeout(2500),
    });
    if (res.status === 401) return { ok: false, reason: "Companion is running but the pairing token is wrong." };
    if (!res.ok) return { ok: false, reason: `Companion error (HTTP ${res.status})` };
    const d = await res.json();
    return { ok: true, version: d.version, platform: d.platform };
  } catch {
    return { ok: false, reason: "Desktop companion not detected. Start it with `npm run companion` on your PC." };
  }
}

export async function companionCheckPath(baseUrl: string, path: string): Promise<boolean | null> {
  try {
    const res = await fetch(`${baseUrl.replace(/\/$/, "")}/exists`, {
      method: "POST",
      headers: { Authorization: `Bearer ${getCompanionToken()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ path }),
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    return Boolean((await res.json()).exists);
  } catch {
    return null;
  }
}

export async function launchGame(game: Game, companionUrl: string): Promise<{ ok: boolean; message: string }> {
  switch (game.launchType) {
    case "steam":
      window.location.href = `steam://rungameid/${game.launchTarget}`;
      return { ok: true, message: `Asked Steam to launch ${game.title}. Your browser may ask permission to open Steam.` };
    case "url": {
      const u = new URL(game.launchTarget);
      if (u.protocol === "http:" || u.protocol === "https:") window.open(u.toString(), "_blank", "noopener,noreferrer");
      else window.location.href = u.toString();
      return { ok: true, message: `Opening ${game.title}…` };
    }
    case "companion": {
      try {
        const res = await fetch(`${companionUrl.replace(/\/$/, "")}/launch`, {
          method: "POST",
          headers: { Authorization: `Bearer ${getCompanionToken()}`, "Content-Type": "application/json" },
          body: JSON.stringify({ path: game.launchTarget, args: game.launchArgs }),
          signal: AbortSignal.timeout(5000),
        });
        const d = await res.json().catch(() => ({}));
        if (!res.ok) return { ok: false, message: d.error || `Companion refused to launch (HTTP ${res.status}).` };
        return { ok: true, message: `${game.title} launched on your PC.` };
      } catch {
        return { ok: false, message: "The OMEN desktop companion isn't running or reachable. Start it and pair it in Settings → Gaming." };
      }
    }
    default:
      return { ok: false, message: "No launch method configured. Edit the game to add Steam, a URL, or an executable path." };
  }
}
