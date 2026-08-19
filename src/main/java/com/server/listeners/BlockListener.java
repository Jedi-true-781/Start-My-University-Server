package com.server.listeners;

import com.server.ServerPlugin;
import com.server.data.PlayerData;
import com.server.utils.ColorUtil;
import org.bukkit.Location;
import org.bukkit.World;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.Listener;
import org.bukkit.event.block.BlockBreakEvent;
import org.bukkit.event.block.BlockPlaceEvent;

/**
 * Tracks block break/place statistics and enforces world-spawn protection
 * for non-privileged players.
 */
public class BlockListener implements Listener {

    private final ServerPlugin plugin;

    public BlockListener(ServerPlugin plugin) {
        this.plugin = plugin;
    }

    @EventHandler(ignoreCancelled = true)
    public void onBlockBreak(BlockBreakEvent event) {
        Player player = event.getPlayer();

        if (isInSpawnProtection(player.getLocation()) && !player.hasPermission("serverplugin.bypass.spawnprotection")) {
            event.setCancelled(true);
            player.sendMessage(ColorUtil.colorize("&cYou cannot break blocks this close to spawn."));
            return;
        }

        PlayerData data = plugin.getPlayerManager().getPlayerData(player);
        if (data != null) {
            data.getStats().incrementBlocksBroken();
        }
    }

    @EventHandler(ignoreCancelled = true)
    public void onBlockPlace(BlockPlaceEvent event) {
        Player player = event.getPlayer();

        if (isInSpawnProtection(player.getLocation()) && !player.hasPermission("serverplugin.bypass.spawnprotection")) {
            event.setCancelled(true);
            player.sendMessage(ColorUtil.colorize("&cYou cannot place blocks this close to spawn."));
            return;
        }

        PlayerData data = plugin.getPlayerManager().getPlayerData(player);
        if (data != null) {
            data.getStats().incrementBlocksPlaced();
        }
    }

    private boolean isInSpawnProtection(Location location) {
        int radius = plugin.getConfigManager().getServerConfig().getSpawnProtectionRadius();
        if (radius <= 0) {
            return false;
        }
        World world = location.getWorld();
        Location spawn = world.getSpawnLocation();
        if (!spawn.getWorld().equals(world)) {
            return false;
        }
        double dx = location.getX() - spawn.getX();
        double dz = location.getZ() - spawn.getZ();
        return (dx * dx + dz * dz) <= (radius * radius);
    }
}
