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
| 3 | Authentication, main lobby, SMP worlds | Not started |
| 4 | Custom hotbar (Player Profile / Server Navigator / Economy) + menus | Not started |
| 5 | Economy + server shop (`prices.yml`) | Not started |
| 6 | Player auction house | Not started |
| 7 | Cosmetic trails (`trails.yml`) | Not started |
| 8 | Ranks (LuckPerms), `/smpadmin`, security/audit logging | Not started |
| 9 | Live Bedrock/browser-client setup (Eaglercraft/Pixel excluded - see `COMPATIBILITY.md`) | Not started |
| 10 | Full acceptance-criteria test pass, hosting prep | Not started |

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
    ├── economy/            Coins currency, shop (Phase 5)
    ├── auction/            player auction house (Phase 6)
    ├── authentication/     register/login (Phase 3)
    ├── lobby/              main lobby behavior (Phase 3)
    ├── cosmetics/          particle trails (Phase 7)
    ├── commands/           all /command implementations
    ├── menus/               inventory GUI framework
    ├── database/            SQLite persistence layer
    └── listeners/           Bukkit event listeners
```

## Customizing the server (beginner guide)

Most things you'll want to change live in config files under
`src/main/resources/`, not in Java code:

- **Server name, colors, welcome messages, world names:** edit
  `config.yml`.
- **Change a sell price / add a sellable item:** edit `prices.yml`
  (populated starting Phase 5 - empty right now).
- **Reword any message players see:** edit `messages.yml`.
- **Add a cosmetic trail:** edit `trails.yml` (Phase 7).
- **Change a menu's title/icons:** edit `menus.yml` (Phase 4).

After editing a config file, either restart the server or (once Phase 8
adds it) run `/smpadmin reload` - no Java knowledge or recompiling
needed for config changes. If you want to change actual *behavior*
(not just numbers/text), that requires editing the matching Java file
under `src/main/java/smp/` and running `mvn clean package` again.

## Current limitation worth knowing

This project was developed inside a sandboxed environment that could
not reach Paper's, GeyserMC's, LuckPerms's, or EngineHub's download
servers - only Maven Central was reachable. That means the Java code
and config structure have been written and manually reviewed carefully,
and the parts that don't need a live Minecraft server (currency math,
etc., once Phase 5 adds them) get real automated tests - but actually
downloading Paper and booting a live server has to happen on your own
machine, following `SETUP_GUIDE.md`. Once you've done that once, later
phases can be tested more normally against your running server.
