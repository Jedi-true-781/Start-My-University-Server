package smp.commands;

import org.bukkit.Bukkit;
import org.bukkit.Location;
import org.bukkit.World;
import org.bukkit.command.CommandSender;
import org.bukkit.entity.Player;
import smp.core.CustomSMPCore;
import smp.core.Text;
import smp.teleport.TeleportService;

/**
 * Handles /spawn, /hub, /lobby, /smp, /back, and /rtp - all free, all
 * routed through the shared {@link TeleportService} so the countdown,
 * combat-tag check, and safe-location check apply consistently. Bukkit-
 * glue; reviewed by hand (see SafeLocationFinder's note).
 */
public class NavigationCommand extends CommandBase {

    private final TeleportService teleportService;

    public NavigationCommand(CustomSMPCore plugin, TeleportService teleportService) {
        super(plugin, true);
        this.teleportService = teleportService;
    }

    @Override
    protected void execute(CommandSender sender, String label, String[] args) {
        Player player = asPlayer(sender);

        switch (label.toLowerCase()) {
            case "spawn":
            case "smp":
                teleportToConfiguredWorld(player, "worlds.survival");
                break;
            case "hub":
            case "lobby":
                teleportToConfiguredWorld(player, "worlds.main-lobby");
                break;
            case "back":
                handleBack(player);
                break;
            case "rtp":
                handleRandomTeleport(player);
                break;
            default:
                break;
        }
    }

    private void teleportToConfiguredWorld(Player player, String configPath) {
        String worldName = plugin.getConfig().getString(configPath);
        World world = worldName != null ? Bukkit.getWorld(worldName) : null;
        if (world == null) {
            player.sendMessage(Text.replace(plugin.getRawMessage("teleport.world-not-set"), "path", configPath));
            return;
        }
        startTeleport(player, world.getSpawnLocation());
    }

    private void handleBack(Player player) {
        Location back = teleportService.getBackLocation(player);
        if (back == null) {
            player.sendMessage(plugin.getMessage("teleport.no-back"));
            return;
        }
        startTeleport(player, back);
    }

    private void handleRandomTeleport(Player player) {
        Location destination = teleportService.findRandomSafeLocation(player.getWorld().getSpawnLocation());
        if (destination == null) {
            player.sendMessage(plugin.getMessage("teleport.no-safe-rtp"));
            return;
        }
        startTeleport(player, destination);
    }

    private void startTeleport(Player player, Location destination) {
        int countdown = teleportService.getSettings().getCountdownSeconds();

        TeleportService.StartResult result = teleportService.startTeleport(
                player,
                destination,
                () -> player.sendMessage(Text.replace(plugin.getRawMessage("teleport.countdown"),
                        "seconds", String.valueOf(countdown))),
                () -> player.sendMessage(plugin.getMessage("teleport.teleported")));

        switch (result) {
            case IN_COMBAT:
                player.sendMessage(plugin.getMessage("teleport.in-combat"));
                break;
            case UNSAFE_DESTINATION:
                player.sendMessage(plugin.getMessage("teleport.unsafe"));
                break;
            case STARTED:
                // Countdown warning (if any) and the arrival message are
                // both handled by the callbacks passed in above.
                break;
        }
    }
}
