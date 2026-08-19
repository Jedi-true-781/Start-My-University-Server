package com.server.managers;

import com.server.ServerPlugin;
import com.server.data.PlayerData;
import org.bukkit.Bukkit;
import org.bukkit.entity.Player;
import org.bukkit.scheduler.BukkitTask;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Owns the in-memory cache of {@link PlayerData}, keyed by UUID (never by
 * name, so renames don't lose data). Handles load-on-join, save-on-quit and
 * a periodic autosave task for players who stay connected a long time.
 */
public class PlayerManager {

    private final ServerPlugin plugin;
    private final Map<UUID, PlayerData> cache = new ConcurrentHashMap<>();
    private BukkitTask autosaveTask;

    public PlayerManager(ServerPlugin plugin) {
        this.plugin = plugin;
    }

    public void loadPlayer(Player player) {
        PlayerData data = plugin.getDatabaseManager().loadSync(player.getUniqueId(), player.getName());
        data.setLastKnownName(player.getName());
        if (data.getStats().getFirstJoin() == 0) {
            data.getStats().setFirstJoin(System.currentTimeMillis());
        }
        data.getStats().setLastJoin(System.currentTimeMillis());
        data.getStats().incrementJoins();
        cache.put(player.getUniqueId(), data);
    }

    public void unloadPlayer(Player player) {
        PlayerData data = cache.remove(player.getUniqueId());
        if (data == null) {
            return;
        }
        data.setLastLocation(player.getLocation());
        data.getStats().setLastQuit(System.currentTimeMillis());
        long sessionLength = System.currentTimeMillis() - data.getStats().getLastJoin();
        if (sessionLength > 0) {
            data.getStats().addPlaytimeMillis(sessionLength);
        }
        plugin.getDatabaseManager().saveAsync(data);
    }

    public PlayerData getPlayerData(UUID uuid) {
        return cache.get(uuid);
    }

    public PlayerData getPlayerData(Player player) {
        return cache.get(player.getUniqueId());
    }

    public boolean isLoaded(UUID uuid) {
        return cache.containsKey(uuid);
    }

    /**
     * Looks up a player's persisted data even if they are currently offline,
     * for commands like /ban that must operate on offline players.
     */
    public PlayerData loadOffline(UUID uuid, String fallbackName) {
        PlayerData cached = cache.get(uuid);
        if (cached != null) {
            return cached;
        }
        return plugin.getDatabaseManager().loadSync(uuid, fallbackName);
    }

    public void saveOffline(PlayerData data) {
        if (!cache.containsKey(data.getUuid())) {
            plugin.getDatabaseManager().saveAsync(data);
        }
    }

    public Map<UUID, PlayerData> getCache() {
        return cache;
    }

    public void startAutosave() {
        int intervalMinutes = plugin.getConfigManager().getConfig().getInt("performance.autosave-interval-minutes", 5);
        long ticks = Math.max(20L, intervalMinutes * 60L * 20L);
        autosaveTask = Bukkit.getScheduler().runTaskTimerAsynchronously(plugin, () -> {
            for (PlayerData data : cache.values()) {
                plugin.getDatabaseManager().saveSync(data);
            }
        }, ticks, ticks);
    }

    public void saveAll() {
        for (PlayerData data : cache.values()) {
            plugin.getDatabaseManager().saveSync(data);
        }
    }

    public void shutdown() {
        if (autosaveTask != null) {
            autosaveTask.cancel();
        }
        for (Player player : Bukkit.getOnlinePlayers()) {
            PlayerData data = cache.get(player.getUniqueId());
            if (data != null) {
                data.setLastLocation(player.getLocation());
            }
        }
        saveAll();
        cache.clear();
    }
}
