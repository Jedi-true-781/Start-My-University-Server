# server/ - this is where the actual Minecraft server lives

This folder is where you'll put the real Paper server jar and where Paper
will create its worlds, logs, and config when it first runs. Almost
everything in here is listed in `.gitignore` on purpose - server data is
machine-specific, can be huge, and (for things like `ops.json` or player
data) shouldn't be committed to git anyway.

## What's already here

- `plugins/` - drop `CustomSMPCore.jar` (built from this repo) and any
  other plugin jars (ViaVersion, GeyserMC, LuckPerms, etc.) here.
- `eula.txt.template` - copy to `eula.txt` and read it before changing
  `eula=false` to `eula=true`. **Only you can accept the EULA** - it's a
  legal agreement between you and Mojang, so this isn't something that
  gets auto-accepted for you.
- `server.properties.template` - copy to `server.properties` and edit to
  taste. Paper will also generate one with its own defaults if you skip
  this step; this template just pre-fills the settings this project cares
  about with sensible values and comments explaining each one.

## What you still need to add yourself

- `paper.jar` (or similar name) - the actual Paper server. Get the exact
  download command from `SETUP_GUIDE.md` Phase 1 or run
  `scripts/download-paper.sh` / `scripts/download-paper.bat`.

See `SETUP_GUIDE.md` in the project root for the full step-by-step.
