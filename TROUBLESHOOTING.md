# Troubleshooting

This grows alongside the project - right now it only covers Phase 1
issues (build and first boot). Each later phase will add its own
section here as new failure modes become possible.

## Build problems

**`mvn clean package` fails with "Could not resolve
io.papermc.paper:paper-api"**
- Almost always means the `<paper.version>` property in `pom.xml`
  doesn't exactly match a real published build. Re-check
  `SETUP_GUIDE.md` Step 5 and copy the exact version string from the
  Paper download page, character for character.
- Make sure you have internet access and nothing (a VPN, a corporate
  firewall) is blocking `repo.papermc.io`.

**`mvn clean package` fails with a Java version error**
- Run `java -version` and `mvn -version`. Both should report Java 25.
  If you have multiple Java versions installed and the wrong one is
  "active," you need to set `JAVA_HOME` to point at the Java 25
  installation.

## Server won't start

**"eula.txt not found" or the server exits immediately after printing
something about the EULA**
- You need `server/eula.txt` with `eula=true` inside it. See
  `SETUP_GUIDE.md` Step 6. This is required by Mojang, not optional.

**"Unsupported API version" when the plugin loads**
- The `api-version` in `src/main/resources/plugin.yml` doesn't match
  the Minecraft version your Paper jar actually is. Fix it to match
  (see `SETUP_GUIDE.md` Step 5), then re-run `mvn clean package` and
  copy the new jar into `server/plugins/` again.

**Server starts but immediately crashes with an "out of memory" style
error**
- Edit `start.sh` / `start.bat` and raise the `-Xmx` value (e.g. `-Xmx4G`
  if you have at least 6-8GB of free RAM). Don't set `-Xmx` higher than
  your computer's actual available RAM.

## Can't connect

**"Can't connect to server" / connection times out, same computer**
- Double check the server console actually shows
  `Done (XX.XXXs)! For help, type "help"` before you try to connect.
- Confirm you used `localhost` (or `127.0.0.1`), not a real IP address,
  for a same-computer connection.

**Can't connect from a second computer on the same network**
- Confirm both computers are on the same WiFi/network.
- Some routers isolate devices from each other ("client isolation" /
  "AP isolation" / "guest network") - check your router's settings if
  this keeps failing.
- This guide intentionally does not cover opening your router to the
  public internet yet - that's a deliberate, separate step we do
  together, not a troubleshooting fix.

## Homes / teleport commands (Phase 3/4)

**"Database error" message, or the plugin disables itself on startup
mentioning the database**
- Check the server has write permission to
  `server/plugins/CustomSMPCore/`. On a fresh install this is almost
  always a file-permission issue, not a code bug.

**`/home` says a home isn't found, but you just set it**
- Home names aren't case-sensitive ("Base" and "base" are the same
  home), but they are per-player - if you're testing with two accounts,
  each needs their own `/sethome`.

**Teleport countdown never seems to cancel when you move**
- Walking in place inside a 1-block space (e.g. against a wall) might
  not register as "moving" by block coordinates. Try moving at least
  one full block.

**Combat-tag never blocks a teleport, even right after being hit**
- Confirm the hit actually came from another *player* (not a mob, not
  fall damage) - only PvP damage sets the combat tag, by design.
- Check `teleportation.yml`'s `combat-tag-seconds` isn't set to `0`
  (that disables the check entirely).

**`/rtp` keeps failing with "couldn't find a safe random location"**
- This can happen in a very small or very flat test world. Try again a
  few times, or increase `random-teleport.max-attempts` in
  `teleportation.yml`.

## Something not listed here

If you hit an error this file doesn't cover, paste the exact error
message (not a paraphrase) - the exact wording usually points straight
at the cause.
