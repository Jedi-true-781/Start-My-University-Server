# Third-Party Notices

This project depends on, but does not include the compiled binaries of
(you download these yourself per `SETUP_GUIDE.md`), the following
software. Each remains under its own license and copyright, owned by its
respective authors - nothing in this repository changes that.

**Honesty note:** the license info below was gathered by web research,
not by opening every project's live `LICENSE` file directly (this
sandbox's network couldn't reach most of these projects' sites). Items
marked "(verify)" are reasonably confident but not 100% certain -
double-check the project's actual repository before relying on this
document for anything legally significant (e.g. redistributing a
modified build).

| Project | Role in this server | License (as best determined) |
|---|---|---|
| [PaperMC / Paper](https://papermc.io/) | Core server software | Mixed - inherits terms from the upstream CraftBukkit/Spigot code it's built on; Paper's own contributed patches are MIT where the individual contributor opted in. See Paper's own `LICENSE.md`. |
| [ViaVersion](https://viaversion.com/) | 1.9+ clients -> newer server protocol bridge | GPL-3.0 (its `api` module is MIT) |
| [ViaBackwards](https://viaversion.com/backwards) | Extends ViaVersion further back (~1.10+) | GPL-3.0 (verify) |
| [ViaRewind](https://viaversion.com/) | Extends bridging to 1.8.x/1.7.x clients | GPL-3.0 (verify) |
| [GeyserMC](https://geysermc.org/) | Bedrock/Pocket/console protocol bridge | GPL-3.0 (verify) |
| [Floodgate](https://geysermc.org/) | Lets Bedrock players join without a Java account | MIT |
| [Vault](https://github.com/MilkBowl/Vault) | Economy/permission API bridge between plugins | LGPL-3.0 |
| [LuckPerms](https://luckperms.net/) | Rank and permission management | MIT |
| [WorldEdit](https://enginehub.org/worldedit) | In-game building/editing tool | GPL-3.0 (verify) |
| [WorldGuard](https://enginehub.org/worldguard) | Region/land protection | GPL-3.0 (verify) |
| [Multiverse-Core](https://github.com/Multiverse/Multiverse-Core) | Multi-world management (auth/lobby/SMP worlds) | GPL-3.0 (verify) |
| [SQLite JDBC (org.xerial)](https://github.com/xerial/sqlite-jdbc) | Local database driver, bundled into CustomSMPCore.jar | Apache License 2.0 |
| [JUnit 5](https://junit.org/junit5/) | Automated test framework (test-only, not shipped) | Eclipse Public License 2.0 |

## Minecraft itself

Minecraft, the Minecraft name, and all related trademarks and assets are
the property of Mojang Studios / Microsoft. This project is **not an
official Minecraft server**, is **not approved by or associated with
Mojang or Microsoft**, and does not include, bundle, or redistribute any
part of the Minecraft client or server software. You must obtain your
own legitimate Minecraft server software (Paper, downloaded from its
official source) and accept Mojang's EULA
(https://www.minecraft.net/en-us/eula) yourself.

## Deliberately excluded: Eaglercraft and "Pixel Client"

This project does not depend on, bundle, or integrate Eaglercraft or any
Eaglercraft-derived client ("Pixel" included). Eaglercraft redistributes
decompiled/recompiled Minecraft client code without Mojang's
authorization and has been the target of an active Mojang DMCA campaign
since 2022. See `COMPATIBILITY.md` for the full reasoning.
