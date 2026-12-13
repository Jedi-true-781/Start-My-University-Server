# OMEN AI

**Your Intelligence. Your Games. Your World.**

OMEN AI is an all-in-one platform for gamers: an AI assistant, a game library and launcher, a multiplayer server browser, game discovery, a community and friends system, a downloads manager and a notification center. It is built with Next.js (App Router), TypeScript and Tailwind CSS, and stores its data in SQLite.

---

## Quick start

Requires Node.js 20 or newer.

```bash
cd omen-ai
npm install
cp .env.example .env.local   # then fill in ANTHROPIC_API_KEY etc.
npm run dev                  # http://localhost:3000
```

Production:

```bash
npm run build && npm start
```

The first account you create becomes the admin (moderator), unless you list admin emails in `ADMIN_EMAILS`.

## Configuration

All settings are environment variables. See `.env.example`.

| Variable | Purpose |
|---|---|
| `APP_URL` | Public URL of the app. Used for password-reset links and the CSRF origin check. |
| `ANTHROPIC_API_KEY` | Key for the AI assistant. **Server-side only**: it is read by the API routes and never sent to the browser. Without it, the assistant shows a clear "not configured" message and everything else still works. |
| `OMEN_AI_MODEL` | Optional model override (default `claude-opus-5-5`). |
| `OMEN_DATA_DIR` | Where the SQLite database, uploads, avatars and downloads are stored (default `./data`). |
| `ADMIN_EMAILS` | Comma-separated emails that get moderator rights at sign-up. |
| `SMTP_*` | Outgoing mail for password resets. If unset, reset links are printed to the server console (development only). |
| `DOWNLOAD_MAX_BYTES`, `DOWNLOAD_MAX_CONCURRENT` | Limits for the downloads manager. |
| `ALLOW_PRIVATE_NETWORK` | Allow server queries and downloads to LAN/private addresses. Defaults to `true` in development and `false` in production (SSRF protection). |

## Features and how they work

### OMEN AI assistant (`/app/ai`)
- Streaming chat through `/api/ai/chat`, which calls the Anthropic API on the server.
- Multiple conversations with saved history, search, rename and delete.
- Five personalities: Standard, Gaming Expert, Coding Assistant, Creative Assistant and Tech Support.
- Upload images (PNG, JPEG, GIF, WebP) and text documents (code, logs, Markdown, CSV, JSON and more). They are stored with the conversation and sent to the model.
- Markdown rendering with code blocks and a copy button on each, plus buttons to copy and regenerate responses. Raw HTML in replies is never rendered.

### Game library (`/app/library`)
- Add games by hand, or pick from the built-in catalog to fill in the details.
- Covers, descriptions, categories, favorites, recently played and install status.
- Custom collections, search, filters and sorting.
- **Launching:** see "Game launching" below.

### Multiplayer server browser (`/app/servers`)
- Add a server with just its address. OMEN detects the game and queries it **from the OMEN server** with the right protocol adapter:
  - **Minecraft Java**: Server List Ping over TCP, including SRV records, MOTD, icon, version and players.
  - **Minecraft Bedrock**: RakNet unconnected ping over UDP.
  - **Source / Steam (A2S_INFO)**: UDP, with challenge handling. Bots are excluded from the player count.
  - **Generic TCP**: online/offline and latency only, for games without a public query protocol.
- Favorites, recently joined, edit, remove, refresh one or all, search and sort, with no limit on the number of servers.
- Favorite servers are re-checked every 5 minutes, and you're notified when one goes online or offline.
- New games: add an adapter in `src/lib/servers/` and register it in `src/lib/servers/index.ts`.

### Discover (`/app/discover`)
A curated catalog with live data from the Steam store when it can be reached: featured games, news and Metacritic scores. Ratings are shown **only** when Steam returns a Metacritic score. If Steam can't be reached, the page says so and shows the curated catalog instead.

### Community, friends and multiplayer lobbies
- Profiles (public, friends-only or private), friend requests, blocking and online presence (live, over Server-Sent Events).
- Posts, comments, likes and groups.
- Looking-for-group lobbies on the Multiplayer page.
- **Moderation:** anyone can report posts, comments or users. Admins review reports at `/app/moderation` and can hide content or ban users.

### Downloads manager (`/app/downloads`)
Real downloads run by the OMEN server: it fetches the URL and streams it into `OMEN_DATA_DIR/downloads/<user>/`. Progress, speed and time remaining are pushed live. You can pause and resume (using HTTP Range when the host supports it) and cancel. Completed files can be saved to your computer from the history list. Unfinished downloads are recovered when the server restarts.

> The downloads manager stores files **on the OMEN server**, not straight onto your PC; browsers don't allow a website to write into arbitrary folders. Use the save button to download a finished file to your computer.

### Notifications
In-app notification center covering friend requests and activity, server status changes, game news, finished downloads, community interactions and AI replies. Delivered live and filtered by your notification settings.

### Accounts and settings
Sign up, log in, log out, forgot/reset password, profile picture, display name, username, bio, email change, password change, active sessions (sign out others), account deletion. Settings cover appearance (dark/light, accent color), privacy, notifications, AI preferences, gaming preferences, language (English, Spanish, French and German for navigation and core labels) and accessibility (reduced motion, high contrast, font scale).

## Game launching and the desktop companion

Browsers cannot run programs on your computer, and OMEN does not pretend they can. A game's **Play** button uses one of these:

1. **Steam games**: a `steam://rungameid/<appid>` link, which your installed Steam client opens.
2. **Launch URL**: any `https://` URL or a custom protocol such as `com.epicgames.launcher://...`, which your OS opens.
3. **Executable path**: needs the **OMEN Desktop Companion**, a small local service included in this repo:

   ```bash
   npm run companion          # or: node companion/omen-companion.mjs
   ```

   It prints a pairing token. Paste it in **Settings → Gaming**. The companion:
   - listens on `127.0.0.1:47615` only,
   - requires the token on every request,
   - accepts requests only from origins listed in `OMEN_ORIGINS` (default `http://localhost:3000`),
   - starts only the exact executable you saved, with no shell (arguments can't inject commands),
   - can check whether an executable exists, which OMEN uses to show install status.

## Security

- **API keys** live only in server environment variables. No client code imports them.
- **Passwords** are hashed with scrypt and a per-user salt. Logins are protected against timing attacks, and the same error is shown for an unknown email and a wrong password.
- **Sessions** use random tokens in an `httpOnly`, `SameSite=Lax` cookie. Only a SHA-256 hash of each token is stored.
- **CSRF**: every state-changing request must come from the app's own origin.
- **Access control**: every query is limited to the signed-in user's data. Profile and post visibility follow privacy settings, blocks and bans. Admin routes require the admin role.
- **Rate limiting** on login, sign-up, password reset, AI chat, posts, server queries and downloads.
- **Input validation** with zod on every endpoint. User text is cleaned of control characters, and URLs must use an allowed scheme (no `javascript:`).
- **Sanitized output**: React escapes all text, and Markdown is rendered with raw HTML turned off.
- **SSRF protection**: server queries and downloads refuse private and loopback addresses in production, including after redirects.
- **Security headers**: `X-Frame-Options: DENY`, `nosniff`, a strict referrer policy and a locked-down permissions policy.

## Architecture

```
src/
  app/                 Next.js routes (landing, auth pages, /app/*, /api/*)
  components/          UI kit, app shell, shared components
  lib/
    db.ts              SQLite schema and connection (better-sqlite3, WAL)
    auth.ts, http.ts   sessions, route wrapper (auth, CSRF, rate limits, errors)
    servers/           game server query adapters
    downloads.ts       download task engine
    ai.ts              personalities and Anthropic client
    steam.ts           cached Steam store/news access
    events.ts          real-time event bus (Server-Sent Events)
companion/             OMEN Desktop Companion (local launcher)
```

**Why SQLite instead of Supabase?** It runs with no external account and keeps the whole stack self-hosted. Data access is behind small modules in `src/lib`, so it can be moved to Postgres or Supabase later.

**Scaling note:** rate limits, presence and the real-time event bus live in the server's memory, so run a single server instance. To run several, move them to Redis or a similar store.

## Integrations that need something external

| Feature | Needs |
|---|---|
| AI assistant | `ANTHROPIC_API_KEY` on the server |
| Password-reset email | SMTP settings (otherwise links go to the server log) |
| Live Steam data, news and ratings | Outbound internet access to `store.steampowered.com` / `api.steampowered.com` |
| Game covers for catalog games | Access to the Steam CDN (a generated cover is shown otherwise) |
| Launching executables | The OMEN Desktop Companion running on your computer |
| Launching Steam or other launchers | That launcher installed on your computer |
