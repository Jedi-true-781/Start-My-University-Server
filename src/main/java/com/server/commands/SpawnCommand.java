package com.server.commands;

import com.server.ServerPlugin;
import org.bukkit.command.CommandSender;
import org.bukkit.entity.Player;

/**
 * Handles /spawn and /setspawn.
 */
public class SpawnCommand extends CommandBase {

    public SpawnCommand(ServerPlugin plugin) {
        super(plugin, null, true);
    }

    @Override
    protected void execute(CommandSender sender, String label, String[] args) {
        Player player = asPlayer(sender);

        if ("setspawn".equalsIgnoreCase(label)) {
            player.getWorld().setSpawnLocation(
                    player.getLocation().getBlockX(), player.getLocation().getBlockY(), player.getLocation().getBlockZ());
            player.sendMessage(plugin.getConfigManager().getMessage("spawn.set"));
            return;
        }

        plugin.getTeleportManager().teleportWithWarmup(player, player.getWorld().getSpawnLocation(), () ->
                player.sendMessage(plugin.getConfigManager().getMessage("spawn.teleported")));
    }
}
