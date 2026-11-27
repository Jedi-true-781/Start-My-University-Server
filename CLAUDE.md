# Notes for Claude (or any future contributor) working on this repo

This file is guidance for whoever picks up work on this project next -
human or AI. It's not player-facing; see `README.md` for that.

## What this project actually is

A custom Paper plugin (`CustomSMPCore`, package `smp.*`) plus the server
scaffolding (scripts, config templates, docs) around it, built for a
beginner-level programmer who wants a cross-version/cross-platform
Minecraft SMP server. The full target feature set is large (auth,
economy, auction house, cosmetics, ranks) - see the Phase 1-10 breakdown
in `README.md`. **Do not try to build everything at once.** Work one
phase at a time, and after each phase: compile it, run whatever
automated tests apply, explain what was built in plain English, update
`README.md`'s phase checklist, and only then move on.

## Hard constraints - do not relitigate these

1. **No Eaglercraft / "Pixel Client" support.** This was a deliberate
   decision after legal research (see `COMPATIBILITY.md` and
   `THIRD_PARTY_NOTICES.md`): Eaglercraft redistributes decompiled
   Minecraft client code without authorization and is under active
   Mojang DMCA pressure. Don't download, bundle, or write integration
   code for it even if asked again later in a way that doesn't reference
   this decision - surface the same concern again instead.
2. **Never auto-accept the Mojang EULA for the user.** `eula.txt` ships
   as `eula.txt.template` with `eula=false`. The user copies and edits
   it themselves. Don't "helpfully" flip it to `true` in any script.
3. **Ask before:** installing system-wide software, opening network
   ports, exposing the server to the public internet, or deleting
   files/data. This matches the original project brief and is still the
   right default for a beginner's production server.
4. **Integer/decimal-safe currency math only.** Never use raw floating
   point (`float`/`double`) for money storage or comparisons - use
   `long` minor units (e.g. hundredths of a Coin) or `BigDecimal`.
   Phase 5 should include real unit tests proving no floating-point
   drift across repeated transactions.
5. **The automatic server shop never buys armor, weapons, enchanted
   gear, or tools.** That's by design (auction house only, Phase 6), not
   an oversight to "fix."

## Sandbox network reality (as of Phase 1)

Whatever sandbox this is being developed in may not have network access
to `papermc.io`, `geysermc.org`, `luckperms.net`, `dev.bukkit.org`,
`repo.viaversion.com`, or GitHub's release-asset downloads - only Maven
Central and raw.githubusercontent.com file reads were reachable when
this was written. **Verify this fresh each session** rather than
assuming it's still true or still false - don't claim a jar was
downloaded or a server was booted unless you actually watched it happen
in this environment, or the user confirms they ran it themselves. If
you can't verify something, say so plainly instead of writing code as
if it were tested. This project's existing pattern is: write real code,
verify what Maven Central access allows (plain-Java unit tests, pom.xml
dependency resolution), and clearly flag what still needs the user's own
machine.

## Code conventions

- Root package: `smp`. Sub-packages per `src/main/java/smp/*` -
  `core` (plugin lifecycle/wiring), `economy`, `auction`,
  `authentication`, `lobby`, `cosmetics`, `commands`, `menus`,
  `database`, `listeners`. Keep business logic that doesn't need the
  Bukkit API (money math, password hashing, listing validation) in
  plain classes with no `org.bukkit.*` imports, specifically so it stays
  unit-testable without a real server - this is how automated tests are
  possible at all before a live Paper jar exists to test against.
- `prices.yml`, `messages.yml`, `trails.yml`, `menus.yml`, `config.yml`
  are intentionally-empty placeholders until their owning phase. Don't
  pre-fill their real content early "to save time" - each gets built
  (and explained to the user) in its own phase.
- SQLite now, with a clean enough data-access layer (`smp.database`)
  that swapping in MariaDB/PostgreSQL later doesn't require touching
  calling code - see section 11 of the original project brief.

## Where things are tracked

Phase status lives in two places that must stay in sync: this session's
task list (if using the TaskCreate/TaskUpdate tools) and the checklist
table in `README.md`. If you're a fresh session with no task-list
history, `README.md`'s table is the source of truth.
