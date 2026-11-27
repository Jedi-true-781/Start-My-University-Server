# CustomSMPCore - Cross-Platform Minecraft SMP Server

A custom Paper server plugin and surrounding setup for a Minecraft SMP
server aiming to support Java Edition 1.8.8 through the current version
(26.3), Bedrock/Pocket Edition, and console Bedrock clients where
allowed - plus a custom authentication lobby, economy, auction house,
and cosmetic trails.

**Not an official Minecraft server. Not approved by or associated with
Mojang or Microsoft.** See `COPYRIGHT.md` and `THIRD_PARTY_NOTICES.md`.

## Start here

- **New to this project / setting it up for the first time:**
  `SETUP_GUIDE.md`
- **Something broke:** `TROUBLESHOOTING.md`
- **What clients/versions are actually supported, and why:**
  `COMPATIBILITY.md`
- **Legal stuff:** `COPYRIGHT.md`, `LICENSE`, `THIRD_PARTY_NOTICES.md`
- **Working on the code itself:** `CLAUDE.md`

## How this is being built

This is a large project, built in phases rather than all at once. Each
phase is compiled/tested, explained, and checkpointed before the next
one starts - see `CLAUDE.md` for why, and don't skip ahead.

| Phase | What it covers | Status |
|---|---|---|
| 1 | Project skeleton, Paper server setup docs/scripts, empty plugin that proves the build pipeline works | **Done** - compiled, verified against Maven Central in this environment. Actual Paper boot is pending on your machine (see `SETUP_GUIDE.md`). |
| 2 | Cross-version compatibility (ViaVersion/ViaBackwards/ViaRewind, GeyserMC/Floodgate config, fallback materials/particles) | Not started |
| 3 | Core infrastructure: SQLite database layer + migrations, shared teleport engine (countdown, combat-tag protection, safe-location checks) used by every teleport feature below | **Done** - the database layer and the business-logic parts of the teleport engine (combat-tag timing) are backed by 28 real passing unit tests (see "What's actually verified" below). The Bukkit-glue parts (safe-location block checks, scheduling) are written and reviewed but need a live server to exercise. |
| 4 | Private homes (free, unlimited by default) + `/spawn` `/hub` `/lobby` `/smp` `/back` `/rtp` | **Done** - home creation/rename/move/delete/limit logic is fully unit tested against a real temporary SQLite database. Command wiring and in-game teleporting are written and reviewed but untested until the server boots. |
| 5 | Authentication, main lobby, SMP world setup (Multiverse) | Not started |
| 6 | Custom hotbar (Player Profile / Server Navigator / Economy) + menus, updated per the clan/leaderboard additions | Not started |
| 7 | Economy + server shop (`prices.yml`) | Not started |
| 8 | Public warps - $1,000 to create, free to visit, ratings/favorites/visit tracking (`warps.yml`) | Not started (needs Phase 7's economy) |
| 9 | Player auction house | Not started |
| 10 | Clan system - bank, vault, land claims, alliances, competitive points (`clans.yml`) | Not started (needs Phase 7's economy) |
| 11 | Leaderboards - richest/kills/mining/building/farming/trading/selling/playtime, weekly/monthly/all-time, clan rankings (`leaderboards.yml`) | Not started (needs stats from combat/economy/clans) |
| 12 | Cosmetic trails (`trails.yml`) | Not started |
| 13 | Help & getting-started system (`help.yml`) | Not started (built last so it can document everything above) |
| 14 | Ranks (LuckPerms), `/smpadmin`, security/audit logging | Not started |
| 15 | Live Bedrock/browser-client setup (Eaglercraft/Pixel excluded - see `COMPATIBILITY.md`) | Not started |
| 16 | Full acceptance-criteria test pass, hosting prep | Not started |

Phases 3-4 were combined because almost every later feature (warps,
`/back`, `/rtp`, clan homes) reuses the same "safe teleport + countdown +
can't-escape-combat" engine and the same SQLite layer - building homes
as the first real feature on top of that infrastructure proves it works
before five other features depend on it.

## Project layout

```
.
├── README.md              you are here
├── CLAUDE.md               guidance for whoever codes this next
├── COPYRIGHT.md / LICENSE / THIRD_PARTY_NOTICES.md
├── COMPATIBILITY.md        what's actually supported, and why
├── SETUP_GUIDE.md          step-by-step setup (grows per phase)
├── TROUBLESHOOTING.md      common problems (grows per phase)
├── start.sh / start.bat    launch the Paper server
├── pom.xml                 Maven build for CustomSMPCore
├── server/                 the live Paper server lives here (gitignored data)
├── backups/                zipped server backups (gitignored contents)
├── scripts/                download-paper.*, backup.sh, etc.
└── src/main/java/smp/
    ├── core/               plugin lifecycle + wiring (CustomSMPCore.java)
    ├── database/            SQLite persistence layer + migrations (Phase 3)
    ├── teleport/            shared teleport engine: countdown, combat-tag
    │                        protection, safe-location checks (Phase 3)
    ├── homes/               private homes (Phase 4)
    ├── warps/               public warps (Phase 8)
    ├── clans/               clan system (Phase 10)
    ├── leaderboard/         leaderboard tracking + GUI (Phase 11)
    ├── help/                help/getting-started system (Phase 13)
    ├── economy/            Coins currency, shop (Phase 7)
    ├── auction/            player auction house (Phase 9)
    ├── authentication/     register/login (Phase 5)
    ├── lobby/              main lobby behavior (Phase 5)
    ├── cosmetics/          particle trails (Phase 12)
    ├── commands/           all /command implementations
    ├── menus/               inventory GUI framework
    └── listeners/           Bukkit event listeners
```

## Commands available right now (Phase 3/4)

| Command | Cost | What it does |
|---|---|---|
| `/sethome [name]` | Free | Create a home, or move an existing one with the same name |
| `/home [name]` | Free | Teleport to a home (name optional if you only have one) |
| `/homes` | Free | List your homes |
| `/delhome <name>` | Free | Delete a home |
| `/renamehome <old> <new>` | Free | Rename a home |
| `/movehome <name>` | Free | Move a home to your current location |
| `/spawn`, `/smp` | Free | Teleport to the survival world's spawn |
| `/hub`, `/lobby` | Free | Teleport to the main lobby |
| `/back` | Free | Return to where you were before your last teleport |
| `/rtp` | Free | Teleport to a random safe spot near spawn |

All of the above are routed through the same shared teleport engine: a
configurable countdown (`teleportation.yml`, default 5 seconds) that
cancels if you move or take damage, and a combat-tag check that blocks
all of them for 15 seconds (configurable) after you're hit by another
player.

## Customizing the server (beginner guide)

Most things you'll want to change live in config files under
`src/main/resources/`, not in Java code:

- **Server name, colors, welcome messages, world names:** edit
  `config.yml`.
- **Home limit (0 = unlimited) / teleport countdown and combat-tag
  timing:** edit `homes.yml` / `teleportation.yml`.
- **Change a sell price / add a sellable item:** edit `prices.yml`
  (populated starting Phase 7 - empty right now).
- **Reword any message players see:** edit `messages.yml`.
- **Add a cosmetic trail:** edit `trails.yml` (Phase 12).
- **Change a menu's title/icons:** edit `menus.yml` (Phase 6).

After editing a config file, either restart the server or (once Phase 14
adds it) run `/smpadmin reload` - no Java knowledge or recompiling
needed for config changes. If you want to change actual *behavior*
(not just numbers/text), that requires editing the matching Java file
under `src/main/java/smp/` and running `mvn clean package` again.

## What's actually verified vs. written-and-reviewed

Being specific about this matters more as the project grows, so here's
the honest breakdown as of Phase 3/4:

**Really tested** (28 real JUnit tests, run against a real temporary
SQLite database in this environment, all passing):
- `smp.database` - schema creation, migration idempotency, data
  surviving a simulated restart.
- `smp.homes` - home create/move/rename/delete, the free-and-unlimited-
  by-default limit logic, case-insensitive name matching, per-player
  isolation (two players can both have a home called "Base").
- `smp.teleport.CombatTagTracker` - tagging, expiry, refresh-on-rehit,
  the zero-duration "disabled" case.

**Written and manually reviewed, but needs a live server to verify**
(this is everything that imports `org.bukkit.*`, which this sandbox
cannot compile against - see `CLAUDE.md`): `SafeLocationFinder`,
`TeleportService`'s actual scheduling/teleporting, `HomeCommand`,
`NavigationCommand`, `TeleportProtectionListener`, and all of
`CustomSMPCore`'s wiring. Once you've booted the server (see
`SETUP_GUIDE.md`), please actually run each command in the table above
- including deliberately testing `/home` while another player is
hitting you, and `/sethome` then `/rtp` into open water or near lava -
and report back what happens.

## Current limitation worth knowing

This project was developed inside a sandboxed environment that could
not reach Paper's, GeyserMC's, LuckPerms's, or EngineHub's download
servers - only Maven Central was reachable. That means the Java code
and config structure have been written and carefully reviewed, and the
parts that don't need a live Minecraft server get real automated tests
(see above) - but actually downloading Paper and booting a live server
has to happen on your own machine, following `SETUP_GUIDE.md`. Once
you've done that once, later phases can be tested more normally against
your running server.
