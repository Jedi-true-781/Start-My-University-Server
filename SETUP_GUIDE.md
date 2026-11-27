# Setup Guide

This guide grows one phase at a time, matching the development plan in
`README.md`. **Right now it only covers Phase 1** (getting a plain Paper
server + the empty CustomSMPCore plugin running on your own computer).
Later phases will add new sections here instead of replacing this one -
if a step below doesn't mention something from your original request
(the economy, auction house, etc.), that's expected; it isn't built yet.

Written for beginners: every command below says exactly where to type it
and what you should see happen.

## Before you start

You need a real computer with internet access - this project was built
and written inside a sandboxed environment that could not reach most
Minecraft-related websites, so none of the download/connection steps
below have been physically run by the assistant that wrote them. That's
not a guess on the code itself (the Java project compiles against
Maven Central cleanly, as proven in this repo's commit history) - it's
just being upfront that "download Paper and boot it" specifically still
needs to happen on your machine, by you, once.

## Step 1: Install Java 25

Paper (the server software) requires Java 25 specifically for current
Minecraft versions (26.x).

**Windows:**
1. Go to https://adoptium.net/temurin/releases/?version=25
2. Download the `.msi` installer for your system (almost always
   "x64" for a normal Windows PC).
3. Run the installer. Accept the defaults.
4. Open a new PowerShell window (search "PowerShell" in the Start menu)
   and type:
   ```
   java -version
   ```
   You should see something mentioning `25` in the output. If you see
   "command not found," restart your computer and try again (this lets
   Windows pick up the new installation).

**macOS:**
1. If you don't have Homebrew yet, install it from https://brew.sh
   (follow the one command it shows you).
2. Open Terminal (Applications → Utilities → Terminal) and run:
   ```
   brew install openjdk@25
   ```
3. Check it worked:
   ```
   java -version
   ```

**Linux (Ubuntu/Debian):**
1. Open a terminal and run:
   ```
   sudo apt update
   sudo apt install -y openjdk-25-jdk
   ```
2. Check it worked:
   ```
   java -version
   ```

## Step 2: Install Maven and Git

**Windows:** download Maven from https://maven.apache.org/download.cgi
(the "Binary zip archive"), unzip it somewhere like `C:\maven`, then add
`C:\maven\bin` to your PATH (search "Edit environment variables" in the
Start menu). Download Git from https://git-scm.com/download/win and run
the installer with defaults.

**macOS:**
```
brew install maven git
```

**Linux:**
```
sudo apt install -y maven git
```

Verify both:
```
mvn -version
git --version
```

## Step 3: Get this project onto your computer

If you haven't already:
```
git clone <your repository's URL>
cd Start-My-University-Server
```

## Step 4: Download the Paper server

Try the automated script first:

- **Windows (PowerShell):**
  ```
  powershell -ExecutionPolicy Bypass -File scripts\download-paper.ps1
  ```
- **macOS/Linux:**
  ```
  ./scripts/download-paper.sh
  ```

If that fails (it was written without being able to test it against the
real API - see the comment at the top of each script), do it by hand:
1. Open https://papermc.io/downloads/paper in your browser.
2. Pick Minecraft version **26.3** (or whatever the current latest is).
3. Click the Download button.
4. Move the downloaded file into this project's `server/` folder and
   rename it to `paper.jar`.

## Step 5: Fix the exact Paper version in two places

Because the download step above wasn't verified here, confirm the exact
version string Paper gave you (it'll be in the downloaded filename, like
`paper-26.3.1-23.jar`, or on the download page) and put it in **both**
of these places:

1. `pom.xml` - the `<paper.version>` property near the top. Paper 26.x
   uses the format `26.3.1.build.23-stable` (not the old
   `-R0.1-SNAPSHOT` style). The download page should show you this
   exact string - copy it precisely.
2. `src/main/resources/plugin.yml` - the `api-version` line should be
   the Minecraft version only (e.g. `'26.3'`), not the full build
   string.

## Step 6: Accept the Minecraft EULA (this has to be a decision you make)

```
cd server
cp eula.txt.template eula.txt
```
Open `server/eula.txt` in any text editor, actually read the EULA link
inside it (https://www.minecraft.net/en-us/eula), and if you agree,
change `eula=false` to `eula=true`. The server will refuse to start
otherwise - that's Mojang's requirement, not something this project
can or should bypass for you.

```
cp server.properties.template server.properties
cd ..
```

## Step 7: Build the CustomSMPCore plugin

From the project root:
```
mvn clean package
```
You should see `BUILD SUCCESS` near the end. The compiled plugin will
be at `target/CustomSMPCore.jar`. Copy it into the server:

**Windows:** `copy target\CustomSMPCore.jar server\plugins\`
**macOS/Linux:** `cp target/CustomSMPCore.jar server/plugins/`

If the build fails with something like "could not resolve
io.papermc.paper:paper-api" - double check Step 5; that's almost always
a version-string mismatch.

## Step 8: Start the server

**Windows:** double-click `start.bat`, or run it from a terminal.
**macOS/Linux:** `./start.sh`

The first boot takes a minute or two and generates a bunch of files.
Watch the console - you're looking for a line like:
```
[Server thread/INFO]: Done (XX.XXXs)! For help, type "help"
```
and, shortly after (from our plugin):
```
[CustomSMPCore] CustomSMPCore enabled successfully. Phase 3/4 checkpoint: database + teleport engine + private homes are wired up.
```
If you see that second line, the plugin loaded and its database
initialized successfully - continue to Step 9, then come back and do
the Phase 3/4 checks below once you've connected.

If instead you see `Disabling CustomSMPCore because the database could
not be initialized`, something's wrong with file permissions in
`server/plugins/CustomSMPCore/` - check the stack trace just above that
line in the console for the actual cause.

## Step 9: Connect locally

1. Open Minecraft Java Edition on the same computer.
2. Multiplayer → Add Server.
3. Server address: `localhost`
4. Join. You should spawn into the default Paper world - the
   auth/lobby/survival worlds themselves don't exist yet (that's Phase
   5), but the homes and teleport commands below already work in
   whatever world you spawn into.

## Step 10: Connect from another computer on your network

1. On the server computer, find its local IP address:
   - Windows: `ipconfig` in Command Prompt, look for "IPv4 Address."
   - macOS/Linux: `ifconfig` or `ip addr`, look for something like
     `192.168.x.x`.
2. On the other computer, use that IP address instead of `localhost` in
   the "Add Server" screen.
3. This only works on the same local network (e.g. same WiFi) - nothing
   has been opened to the public internet yet. **Don't open your router
   to the internet until you've asked about it and we've gone through
   port forwarding / firewall rules together** - that's a real security
   decision, not a default step.

## Step 11: Test Phase 3/4 (private homes + free teleport commands)

This is the part that genuinely needs a real player testing it in game -
"BUILD SUCCESS" from Step 7 doesn't prove any of this actually works in
a live server, only playing it does.

1. Run `/sethome base`. You should see "Home 'base' created. This is
   always free."
2. Walk a short distance away, then run `/home base`. You should see a
   5-second countdown message, then get teleported back. Try moving
   during the countdown - it should cancel with a message.
3. Run `/homes` - it should list `base`.
4. Run `/spawn`, `/hub`, and `/back` - each should work the same way
   (countdown, cancel-on-move).
5. Run `/rtp` a few times - you should land in different safe-looking
   spots each time, never in water/lava/underground.
6. **The combat-tag check needs a second player** (or a second Minecraft
   account) - have them hit you with a sword, then immediately try
   `/home base`. You should be blocked with "You can't teleport home
   while in combat." for about 15 seconds.
7. Run `/delhome base`, then `/home base` again - it should say "not
   found."
8. Stop the server (Ctrl+C in its console, or type `stop`), then start
   it again. Run `/sethome base` and `/home base` again to confirm it
   still works after a restart - homes are stored in
   `server/plugins/CustomSMPCore/smp-data.db`.

If any of these don't match what's described, that's useful - it means
something in the Bukkit-glue code (the parts this sandbox couldn't test
itself, see `README.md`'s "What's actually verified" section) needs a
fix. Report back exactly what happened instead of what you expected.

## What's next

Phase 2 (cross-version compatibility: ViaVersion/ViaBackwards/ViaRewind,
GeyserMC/Floodgate) gets its own section here once it's built. See
`README.md` for the full phase list and current status.
