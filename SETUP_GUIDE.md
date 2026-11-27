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
[CustomSMPCore] CustomSMPCore enabled successfully. Phase 1 checkpoint: plugin pipeline works.
```
If you see that second line, **Phase 1 is genuinely done** - the whole
Java → Maven → Paper → plugin pipeline works.

## Step 9: Connect locally

1. Open Minecraft Java Edition on the same computer.
2. Multiplayer → Add Server.
3. Server address: `localhost`
4. Join. You should spawn into the default Paper world (nothing
   custom yet - that starts in Phase 3).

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

## What's next

Phase 2 (cross-version compatibility: ViaVersion/ViaBackwards/ViaRewind,
GeyserMC/Floodgate) gets its own section here once it's built. See
`README.md` for the full phase list and current status.
