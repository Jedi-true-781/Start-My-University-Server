package com.server.managers;

import com.server.ServerPlugin;
import com.server.teleport.PendingTeleport;
import com.server.teleport.TeleportRequest;
import com.server.utils.ColorUtil;
import com.server.utils.LocationUtil;
import com.server.utils.PermissionUtil;
import org.bukkit.Bukkit;
import org.bukkit.Location;
import org.bukkit.entity.Player;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.logging.Level;

/**
 * Handles /tpa request lifecycle, teleport warmups (with cancel-on-move /
 * cancel-on-damage), per-player cooldowns, and safe-location teleportation.
 */
public class TeleportManager {

    private final ServerPlugin plugin;

    /** Keyed by target UUID - a target can only have one pending request at a time. */
    private final Map<UUID, TeleportRequest> pendingRequests = new ConcurrentHashMap<>();
    private final Map<UUID, PendingTeleport> pendingTeleports = new ConcurrentHashMap<>();
    private final Map<UUID, Long> cooldowns = new ConcurrentHashMap<>();

    public TeleportManager(ServerPlugin plugin) {
        this.plugin = plugin;
    }

    public void sendRequest(Player requester, Player target) {
        int timeout = plugin.getConfigManager().getConfig().getInt("teleport.request-timeout-seconds", 60);
        pendingRequests.put(target.getUniqueId(),
                new TeleportRequest(requester.getUniqueId(), target.getUniqueId(),
                        System.currentTimeMillis() + timeout * 1000L));

        Bukkit.getScheduler().runTaskLater(plugin, () -> {
            TeleportRequest request = pendingRequests.get(target.getUniqueId());
            if (request != null && request.getRequester().equals(requester.getUniqueId()) && request.isExpired()) {
                pendingRequests.remove(target.getUniqueId());
                Player requesterPlayer = Bukkit.getPlayer(requester.getUniqueId());
                if (requesterPlayer != null) {
                    requesterPlayer.sendMessage(ColorUtil.replacePlaceholders(
                            plugin.getConfigManager().getMessage("teleport.request-expired"),
                            "player", target.getName()));
                }
            }
        }, timeout * 20L);
    }

    public TeleportRequest getPendingRequest(UUID target) {
        TeleportRequest request = pendingRequests.get(target);
        if (request != null && request.isExpired()) {
            pendingRequests.remove(target);
            return null;
        }
        return request;
    }

    public void clearRequest(UUID target) {
        pendingRequests.remove(target);
    }

    public boolean isOnCooldown(Player player) {
        if (player.hasPermission(PermissionUtil.BYPASS_COOLDOWN)) {
            return false;
        }
        Long expiry = cooldowns.get(player.getUniqueId());
        return expiry != null && System.currentTimeMillis() < expiry;
    }

    public long getRemainingCooldown(Player player) {
        Long expiry = cooldowns.get(player.getUniqueId());
        if (expiry == null) {
            return 0;
        }
        return Math.max(0, (expiry - System.currentTimeMillis()) / 1000);
    }

    private void applyCooldown(Player player) {
        int seconds = plugin.getConfigManager().getConfig().getInt("teleport.cooldown-seconds", 30);
        if (seconds > 0 && !player.hasPermission(PermissionUtil.BYPASS_COOLDOWN)) {
            cooldowns.put(player.getUniqueId(), System.currentTimeMillis() + seconds * 1000L);
        }
    }

    /**
     * Begins a (possibly delayed) teleport of the player to the destination,
     * respecting configured warmup time, and performs a safe-location check.
     */
    public void teleportWithWarmup(Player player, Location destination, Runnable onComplete) {
        int warmup = player.hasPermission(PermissionUtil.BYPASS_COOLDOWN)
                ? 0 : plugin.getConfigManager().getConfig().getInt("teleport.warmup-seconds", 3);

        if (warmup <= 0) {
            executeTeleport(player, destination);
            if (onComplete != null) {
                onComplete.run();
            }
            return;
        }

        player.sendMessage(ColorUtil.replacePlaceholders(
                plugin.getConfigManager().getMessage("teleport.warmup"), "seconds", String.valueOf(warmup)));

        Location origin = player.getLocation();
        org.bukkit.scheduler.BukkitTask task = Bukkit.getScheduler().runTaskLater(plugin, () -> {
            pendingTeleports.remove(player.getUniqueId());
            executeTeleport(player, destination);
            if (onComplete != null) {
                onComplete.run();
            }
        }, warmup * 20L);

        pendingTeleports.put(player.getUniqueId(), new PendingTeleport(origin, task));
    }

    public boolean cancelIfMoved(Player player, Location from, Location to) {
        if (!plugin.getConfigManager().getConfig().getBoolean("teleport.cancel-on-move", true)) {
            return false;
        }
        PendingTeleport pending = pendingTeleports.get(player.getUniqueId());
        if (pending == null) {
            return false;
        }
        if (from.getBlockX() != to.getBlockX() || from.getBlockY() != to.getBlockY() || from.getBlockZ() != to.getBlockZ()) {
            pending.cancel();
            pendingTeleports.remove(player.getUniqueId());
            player.sendMessage(plugin.getConfigManager().getMessage("teleport.request-cancelled-move"));
            return true;
        }
        return false;
    }

    public boolean cancelIfDamaged(Player player) {
        if (!plugin.getConfigManager().getConfig().getBoolean("teleport.cancel-on-damage", true)) {
            return false;
        }
        PendingTeleport pending = pendingTeleports.remove(player.getUniqueId());
        if (pending == null) {
            return false;
        }
        pending.cancel();
        player.sendMessage(plugin.getConfigManager().getMessage("teleport.request-cancelled-damage"));
        return true;
    }

    public boolean hasPendingTeleport(Player player) {
        return pendingTeleports.containsKey(player.getUniqueId());
    }

    private void executeTeleport(Player player, Location destination) {
        Location safeDestination = destination;
        if (plugin.getConfigManager().getConfig().getBoolean("teleport.safe-teleport-checks", true)) {
            safeDestination = LocationUtil.findSafeLocation(destination);
            if (safeDestination == null) {
                player.sendMessage(plugin.getConfigManager().getMessage("teleport.unsafe-location"));
                return;
            }
        }
        player.teleport(safeDestination);
        player.sendMessage(plugin.getConfigManager().getMessage("teleport.teleported"));
        applyCooldown(player);

        if (plugin.getConfigManager().getConfig().getBoolean("logging.log-teleports", true)) {
            plugin.getLogger().log(Level.INFO, player.getName() + " teleported to "
                    + formatLocation(safeDestination));
        }
    }

    private String formatLocation(Location location) {
        return String.format("%s @ %.1f, %.1f, %.1f",
                location.getWorld().getName(), location.getX(), location.getY(), location.getZ());
    }
}
