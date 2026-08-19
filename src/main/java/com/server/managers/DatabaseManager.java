package com.server.managers;

import com.server.ServerPlugin;
import com.server.data.PlayerData;
import org.bukkit.Bukkit;

import java.util.UUID;
import java.util.function.Consumer;

/**
 * Facade over the configured {@link DataStore} (file or MySQL). Provides
 * both synchronous access (for use during shutdown, when the scheduler is
 * unavailable) and async helpers to keep I/O off the main thread.
 */
public class DatabaseManager {

    private final ServerPlugin plugin;
    private DataStore store;

    public DatabaseManager(ServerPlugin plugin) {
        this.plugin = plugin;
    }

    public void init() {
        String type = plugin.getConfigManager().getConfig().getString("storage.type", "FILE");
        if ("MYSQL".equalsIgnoreCase(type)) {
            store = new MySQLDataStore(plugin);
        } else {
            store = new FileDataStore(plugin);
        }
        store.init();
        plugin.getLogger().info("Storage backend initialized: " + type.toUpperCase());
    }

    public PlayerData loadSync(UUID uuid, String fallbackName) {
        return store.load(uuid, fallbackName);
    }

    public void loadAsync(UUID uuid, String fallbackName, Consumer<PlayerData> callback) {
        Bukkit.getScheduler().runTaskAsynchronously(plugin, () -> {
            PlayerData data = store.load(uuid, fallbackName);
            Bukkit.getScheduler().runTask(plugin, () -> callback.accept(data));
        });
    }

    public void saveSync(PlayerData data) {
        store.save(data);
    }

    public void saveAsync(PlayerData data) {
        if (!plugin.isEnabled()) {
            store.save(data);
            return;
        }
        Bukkit.getScheduler().runTaskAsynchronously(plugin, () -> store.save(data));
    }

    public void shutdown() {
        if (store != null) {
            store.close();
        }
    }
}
