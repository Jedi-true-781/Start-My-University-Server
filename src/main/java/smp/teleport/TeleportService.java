package smp.teleport;

import org.bukkit.Bukkit;
import org.bukkit.Location;
import org.bukkit.entity.Player;
import org.bukkit.plugin.Plugin;
import org.bukkit.scheduler.BukkitTask;

import java.util.Map;
import java.util.Random;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Shared teleport engine used by every teleport feature in the project
 * (homes, warps, spawn, hub, rtp, back, and later clan homes), so the
 * countdown / combat-tag / safe-location / cancel-on-move / cancel-on-
 * damage rules only need to be written once and apply everywhere
 * consistently. This is Bukkit-glue code (it schedules real tasks and
 * teleports real players) so it's reviewed by hand, not unit tested -
 * the parts it delegates to ({@link CombatTagTracker}, {@link
 * TeleportSettings}) ARE unit tested; see their test classes.
 */
public class TeleportService {

    private final Plugin plugin;
    private final TeleportSettings settings;
    private final CombatTagTracker combatTagTracker;
    private final Random random = new Random();

    private final Map<UUID, Location> lastLocationBeforeTeleport = new ConcurrentHashMap<>();
    private final Map<UUID, PendingTeleport> pending = new ConcurrentHashMap<>();

    public TeleportService(Plugin plugin, TeleportSettings settings, CombatTagTracker combatTagTracker) {
        this.plugin = plugin;
        this.settings = settings;
        this.combatTagTracker = combatTagTracker;
    }

    public enum StartResult {
        STARTED,
        IN_COMBAT,
        UNSAFE_DESTINATION
    }

    /**
     * Begins (possibly delayed) teleportation. Records the player's
     * current location first so {@code /back} can return to it
     * afterwards - callers don't need to do that themselves.
     *
     * {@code onCountdownStart} only runs once combat/safety checks have
     * already passed and a countdown is actually about to begin - never
     * call it yourself before calling this method, or a player who gets
     * rejected for being in combat would see a misleading "teleporting
     * in N seconds" message first.
     */
    public StartResult startTeleport(Player player, Location destination, Runnable onCountdownStart, Runnable onArrive) {
        long now = System.currentTimeMillis();
        if (combatTagTracker.isInCombat(player.getUniqueId(), now)) {
            return StartResult.IN_COMBAT;
        }

        Location safeDestination = SafeLocationFinder.isSafe(destination)
                ? destination : SafeLocationFinder.findNearestSafe(destination);
        if (safeDestination == null) {
            return StartResult.UNSAFE_DESTINATION;
        }

        rememberForBack(player);

        if (settings.getCountdownSeconds() <= 0) {
            player.teleport(safeDestination);
            if (onArrive != null) {
                onArrive.run();
            }
            return StartResult.STARTED;
        }

        if (onCountdownStart != null) {
            onCountdownStart.run();
        }

        Location originAtRequestTime = player.getLocation();
        BukkitTask task = Bukkit.getScheduler().runTaskLater(plugin, () -> {
            pending.remove(player.getUniqueId());
            player.teleport(safeDestination);
            if (onArrive != null) {
                onArrive.run();
            }
        }, settings.getCountdownSeconds() * 20L);

        pending.put(player.getUniqueId(), new PendingTeleport(originAtRequestTime, task));
        return StartResult.STARTED;
    }

    /** A random safe spot within the configured radius of the given center, or null if none was found in time. */
    public Location findRandomSafeLocation(Location center) {
        int radius = settings.getRtpRadiusBlocks();
        for (int attempt = 0; attempt < settings.getRtpMaxAttempts(); attempt++) {
            int dx = random.nextInt(radius * 2) - radius;
            int dz = random.nextInt(radius * 2) - radius;
            Location candidate = center.clone().add(dx, 0, dz);
            candidate.setY(candidate.getWorld().getHighestBlockYAt(candidate) + 1);
            Location safe = SafeLocationFinder.isSafe(candidate) ? candidate : null;
            if (safe != null) {
                return safe;
            }
        }
        return null;
    }

    public TeleportSettings getSettings() {
        return settings;
    }

    public boolean hasPendingTeleport(Player player) {
        return pending.containsKey(player.getUniqueId());
    }

    /** Call from a PlayerMoveEvent listener. Returns true if a pending teleport was cancelled. */
    public boolean cancelIfMoved(Player player, Location from, Location to) {
        if (!settings.isCancelOnMove()) {
            return false;
        }
        PendingTeleport candidate = pending.get(player.getUniqueId());
        if (candidate == null) {
            return false;
        }
        boolean actuallyMoved = from.getBlockX() != to.getBlockX()
                || from.getBlockY() != to.getBlockY()
                || from.getBlockZ() != to.getBlockZ();
        if (actuallyMoved) {
            candidate.task().cancel();
            pending.remove(player.getUniqueId());
            return true;
        }
        return false;
    }

    /** Call from a damage listener. Returns true if a pending teleport was cancelled. */
    public boolean cancelIfDamaged(Player player) {
        if (!settings.isCancelOnDamage()) {
            return false;
        }
        PendingTeleport candidate = pending.remove(player.getUniqueId());
        if (candidate == null) {
            return false;
        }
        candidate.task().cancel();
        return true;
    }

    private void rememberForBack(Player player) {
        lastLocationBeforeTeleport.put(player.getUniqueId(), player.getLocation());
    }

    /** The location the player was at right before their most recent teleport, for /back. */
    public Location getBackLocation(Player player) {
        return lastLocationBeforeTeleport.get(player.getUniqueId());
    }

    private record PendingTeleport(Location origin, BukkitTask task) {
    }
}
