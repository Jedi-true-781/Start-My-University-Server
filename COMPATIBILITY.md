# Compatibility Matrix

This describes what this project is *designed* to support and the real
technical/legal reasons behind each decision. Items marked **Untested**
have not actually been connection-tested by a real client yet - that only
happens starting Phase 10, once a live server exists. Don't tell players
something is supported until it's moved out of that column; see
`README.md`'s phase checklist for current status.

## How the cross-version bridge actually works

You do **not** run two servers (an "old" one and a "new" one). You run
**one** Paper server on the latest Minecraft version (currently 26.3), and
three plugins translate older clients' network protocol up to match it:

- **ViaVersion** - lets newer-ish older clients (1.9 and up) talk to a
  newer server.
- **ViaBackwards** - extends that further back, roughly to 1.10.
- **ViaRewind** - extends it all the way back to 1.8.x and 1.7.x, which
  is why it's needed for your 1.8.8 requirement specifically.

All three must be installed together, from the same release/build
channel, for the full 1.8.8-26.3 range to work. Mixing versions between
them is a common source of "client can connect but everything is broken"
bugs.

Bedrock/Pocket/console clients are a *different* protocol entirely
(RakNet, not the Java TCP protocol), so they go through a separate
bridge:

- **GeyserMC** translates the Bedrock protocol to the Java protocol Paper
  speaks.
- **Floodgate** lets those translated players join without needing a
  separate Java account/login - this is what makes "Bedrock players
  don't need to buy Java" work, legitimately, through Microsoft's own
  Bedrock authentication.

## Matrix

| Client | Status | Mechanism | Notes |
|---|---|---|---|
| Java Edition 26.3 (current) | **Untested** - supported by design | Native (no bridge needed) | Runs directly against Paper 26.3. |
| Java Edition 1.21.x - 26.2 | **Untested** - supported by design | Native | Any client newer than ViaRewind's floor connects natively; Paper itself handles minor native version differences within reason. |
| Java Edition 1.8.8 | **Untested** - supported by design | ViaVersion + ViaBackwards + ViaRewind | This is the whole reason those three plugins are required together. |
| Java Edition 1.9 - 1.20.x (intermediate) | **Untested** - supported by design | ViaVersion (+ ViaBackwards for the older end of this range) | Covered automatically once Via* is installed for 1.8.8 - no extra config per version. |
| Bedrock Edition (Windows, Android, iOS) | **Untested** - supported by design | GeyserMC + Floodgate | Needs a separate Bedrock listening port - set up in Phase 9. |
| Pocket Edition (legacy MCPE) | **Untested** - supported by design | GeyserMC + Floodgate | Same bridge as Bedrock; "Pocket Edition" and "Bedrock Edition" are the same client family on current MC versions. |
| Xbox / PlayStation / Nintendo Switch | **Untested** - supported by design, with caveats | GeyserMC + Floodgate | These are Bedrock Edition under the hood, so the same bridge applies **if** the console in question allows connecting to third-party/non-Realms servers. Microsoft's own platform policies (not this server) decide that, and it varies by console/region/account settings - verify on the actual device before promising this to players. |
| Eaglercraft (any version/fork) | **Not supported - will not be built** | n/a | Eaglercraft is a browser client built from decompiled/recompiled Minecraft client code, distributed without Mojang's authorization. Mojang has run an active DMCA takedown campaign against it since 2022 (via their agent AppDetex), and both hosting and (per most legal commentary) running a server built around it conflict with Minecraft's EULA, which prohibits redistributing the game client. This project will not download, bundle, or write integration code for it. If you choose to add an Eaglercraft bridge yourself, elsewhere, outside this project, that's a decision - and legal risk - you're taking on independently. |
| "Pixel Client" | **Not supported - will not be built** | n/a | In the research done for this project, "Pixel" did not turn up as an independent project - the only references found describe it as a skin/fork *of* Eaglercraft aimed at low-end devices. It inherits the same issue above. |

## Fallback behavior for older clients

Some newer game features (block types, particles, items) don't exist on
older clients. ViaBackwards/ViaRewind substitute the closest equivalent
automatically for *vanilla* Minecraft content. For CustomSMPCore's own
custom menus and cosmetics, Phase 2 and Phase 7 will define specific
fallback materials/particles (e.g. a plain `FLAME` particle standing in
for a newer particle type that doesn't exist pre-1.13) rather than
assuming Via* catches everything - Via* mainly protects vanilla gameplay,
not custom plugin GUIs.

## Revisiting this matrix

Every time a real client actually connects and is confirmed working
(Phase 9-10), update its row here from "Untested - supported by design"
to "**Confirmed working**" with the date and MC version you tested. Don't
change a row to "confirmed" based on assumption, even if it "should"
work - that's the whole point of keeping this separate from the design
intent above it.
