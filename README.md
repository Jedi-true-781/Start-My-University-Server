# ServerPlugin — Minecraft 1.12.2 Server Framework

A production-ready core plugin for Spigot/Bukkit 1.12.2 servers: player
management, teleportation, homes, warps, moderation, a virtual economy,
chat handling, and a pluggable file/MySQL storage layer.

## Requirements

- Java 8+
- Maven 3.6+
- A Minecraft 1.12.2 Spigot or Paper server jar to run against

## Building

The project depends on `spigot-api` from Spigot's own Maven repository,
which is not mirrored on Maven Central for licensing reasons. If your
build environment can reach `hub.spigotmc.org`, a normal build works:

```bash
mvn clean package
```

The shaded jar is produced at `target/ServerPlugin.jar`.

If your network cannot reach SpigotMC's repository (common in sandboxed
CI), build the API locally first with Spigot's official BuildTools, which
installs `spigot-api` into your local `~/.m2` repository:

```bash
curl -O https://hub.spigotmc.org/jenkins/job/BuildTools/lastSuccessfulBuild/artifact/target/BuildTools.jar
java -jar BuildTools.jar --rev 1.12.2
mvn clean package
```

## Installation

1. Build the plugin (or download a release jar).
2. Copy `ServerPlugin.jar` into your server's `plugins/` folder.
3. Start the server once to generate `plugins/ServerPlugin/config.yml`,
   `messages.yml`, and `warps.yml`.
4. Edit the generated configs to taste, then `/serverreload` (or restart)
   to apply changes.

## Project Layout

```
src/main/java/com/server/
├── ServerPlugin.java        # main plugin class, lifecycle + wiring
├── commands/                # CommandExecutor implementations
├── listeners/                # Bukkit event listeners
├── managers/                  # business logic + storage
├── data/                      # plain data model classes
├── teleport/                  # teleport-request/warmup state
└── utils/                     # stateless helpers
src/main/resources/
├── plugin.yml
├── config.yml
├── messages.yml
└── warps.yml
```

## Architecture Notes

- **Storage abstraction** (`managers/DataStore.java`) has two
  implementations — `FileDataStore` (one YAML file per player under
  `plugins/ServerPlugin/playerdata/`) and `MySQLDataStore` (a single table,
  homes serialized as an embedded YAML blob). Select the backend with
  `storage.type: FILE|MYSQL` in `config.yml`. `DatabaseManager` wraps
  whichever is configured and exposes both sync (used at shutdown) and
  async (used during gameplay) save/load helpers.
- **Players are tracked by UUID**, never by name, so data survives
  renames. `PlayerManager` holds the online-player cache; `PlayerData`
  carries homes, balance, stats, mute/ban state and last-known location.
- **Config hot-reload**: `/serverreload` calls `ConfigManager.reload()`
  (re-reads `config.yml`/`messages.yml`) and `WarpManager.load()` — no
  restart needed.
- **Safe teleportation**: `LocationUtil.findSafeLocation` checks for solid
  ground and non-suffocating space before any teleport completes;
  `TeleportManager` layers on configurable warmup (cancel-on-move /
  cancel-on-damage) and per-player cooldowns.
- **Vanilla commands**: `/gamemode`, `/difficulty`, and `/time set` are
  left to Bukkit's own vanilla command implementations (already permission
  gated via `minecraft.command.*` nodes) rather than reimplemented, to
  avoid overriding trusted vanilla behavior.

## Commands & Permissions

| Command | Permission | Description |
|---|---|---|
| `/tpa <player>` | `serverplugin.tpa` | Request to teleport to a player |
| `/tpaccept` | `serverplugin.tpa` | Accept a pending teleport request |
| `/tpdeny` | `serverplugin.tpa` | Deny a pending teleport request |
| `/home [name]` | `serverplugin.home` | Teleport to a home |
| `/sethome [name]` | `serverplugin.sethome` | Set a home at your location |
| `/delhome <name>` | `serverplugin.sethome` | Delete a home |
| `/warp <name>` | `serverplugin.warp` | Teleport to a warp |
| `/warps` | `serverplugin.warp` | List all warps |
| `/setwarp <name>` | `serverplugin.setwarp` | Create a warp |
| `/delwarp <name>` | `serverplugin.setwarp` | Delete a warp |
| `/ban <player> [reason]` | `serverplugin.ban` | Ban a player |
| `/unban <player>` | `serverplugin.ban` | Unban a player |
| `/kick <player> [reason]` | `serverplugin.kick` | Kick a player |
| `/mute <player> [duration] [reason]` | `serverplugin.mute` | Mute a player (e.g. `30m`, `2h`, `1d`, `perm`) |
| `/unmute <player>` | `serverplugin.mute` | Unmute a player |
| `/broadcast <message>` | `serverplugin.broadcast` | Server-wide announcement |
| `/serverreload` | `serverplugin.reload` | Reload config without restarting |
| `/msg <player> <message>` | `serverplugin.msg` | Private message (aliases `/tell`, `/w`) |
| `/balance [player]` | `serverplugin.economy` | Check a balance (alias `/bal`) |
| `/pay <player> <amount>` | `serverplugin.economy.pay` | Pay another player |
| `/eco <give\|take\|set> <player> <amount>` | `serverplugin.economy.admin` | Admin currency control |
| `/spawn` | `serverplugin.spawn` | Teleport to world spawn |
| `/setspawn` | `serverplugin.setspawn` | Set world spawn to your location |

`serverplugin.admin` (default: op) grants every moderation/admin node.
See `plugin.yml` for the full permission tree, including bypass nodes
(`serverplugin.bypass.cooldown`, `.spawnprotection`, `.spam`, `.pvp`).

## Configuration

- `config.yml` — server identity, chat, teleport, homes, economy,
  moderation defaults, storage backend, logging, and performance settings.
- `messages.yml` — every player-facing message, with `&`-color codes and
  `{placeholder}` substitution.
- `warps.yml` — persisted warp locations (managed via `/setwarp`/`/delwarp`).

## Troubleshooting

- **"Unknown command"** — confirm the jar loaded without errors in the
  console (`plugins` command should list `ServerPlugin`), and that
  `plugin.yml` was packaged correctly (`unzip -p ServerPlugin.jar plugin.yml`).
- **MySQL connection failures** — the plugin falls back to logging the
  error and returning empty player data rather than crashing; check
  `storage.mysql.*` credentials in `config.yml` and that the DB is
  reachable from the server host.
- **Players not saving on crash** — data is saved on quit and on an
  autosave timer (`performance.autosave-interval-minutes`); a hard crash
  between saves can lose the most recent session's changes, same as any
  file/DB-backed plugin.
