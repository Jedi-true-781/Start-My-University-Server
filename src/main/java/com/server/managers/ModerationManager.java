package com.server.managers;

import com.server.ServerPlugin;
import com.server.data.PlayerData;
import org.bukkit.OfflinePlayer;

import java.util.UUID;
import java.util.concurrent.TimeUnit;

/**
 * Ban/kick/mute logic. Ban and mute state live on {@link PlayerData} so they
 * persist through the configured storage backend and survive name changes.
 */
public class ModerationManager {

    private final ServerPlugin plugin;

    public ModerationManager(ServerPlugin plugin) {
        this.plugin = plugin;
    }

    private PlayerData resolve(String name) {
        OfflinePlayer offline = plugin.getServer().getOfflinePlayer(name);
        UUID uuid = offline.getUniqueId();
        return plugin.getPlayerManager().loadOffline(uuid, name);
    }

    public boolean ban(String name, String reason, long durationMillis) {
        PlayerData data = resolve(name);
        if (data.isBanned()) {
            return false;
        }
        data.ban(durationMillis, reason == null || reason.isEmpty() ? "No reason specified" : reason);
        plugin.getPlayerManager().saveOffline(data);
        return true;
    }

    public boolean unban(String name) {
        PlayerData data = resolve(name);
        if (!data.isBanned()) {
            return false;
        }
        data.unban();
        plugin.getPlayerManager().saveOffline(data);
        return true;
    }

    public boolean isBanned(UUID uuid, String name) {
        PlayerData data = plugin.getPlayerManager().loadOffline(uuid, name);
        return data.isBanned();
    }

    public boolean mute(String name, String reason, long durationMillis) {
        PlayerData data = resolve(name);
        data.mute(durationMillis, reason == null || reason.isEmpty() ? "No reason specified" : reason);
        plugin.getPlayerManager().saveOffline(data);
        return true;
    }

    public boolean unmute(String name) {
        PlayerData data = resolve(name);
        if (!data.isMuted()) {
            return false;
        }
        data.unmute();
        plugin.getPlayerManager().saveOffline(data);
        return true;
    }

    public long parseDurationMillis(String input) {
        if (input == null || input.equalsIgnoreCase("perm") || input.equalsIgnoreCase("permanent")) {
            return 0;
        }
        try {
            char unit = input.charAt(input.length() - 1);
            long value = Long.parseLong(input.substring(0, input.length() - 1));
            switch (Character.toLowerCase(unit)) {
                case 's': return TimeUnit.SECONDS.toMillis(value);
                case 'm': return TimeUnit.MINUTES.toMillis(value);
                case 'h': return TimeUnit.HOURS.toMillis(value);
                case 'd': return TimeUnit.DAYS.toMillis(value);
                default: return TimeUnit.MINUTES.toMillis(Long.parseLong(input));
            }
        } catch (NumberFormatException e) {
            return TimeUnit.MINUTES.toMillis(
                    plugin.getConfigManager().getConfig().getLong("moderation.mute-default-duration-minutes", 60));
        }
    }
}
