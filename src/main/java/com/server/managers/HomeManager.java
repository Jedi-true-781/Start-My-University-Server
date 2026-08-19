package com.server.managers;

import com.server.ServerPlugin;
import com.server.data.Home;
import com.server.data.PlayerData;
import org.bukkit.Location;
import org.bukkit.entity.Player;

/**
 * Business logic around per-player homes: enforces the home limit and
 * delegates storage to the player's {@link PlayerData}.
 */
public class HomeManager {

    private final ServerPlugin plugin;

    public HomeManager(ServerPlugin plugin) {
        this.plugin = plugin;
    }

    public int getHomeLimit(Player player) {
        if (player.hasPermission("serverplugin.home.vip")) {
            return plugin.getConfigManager().getConfig().getInt("homes.max-homes-vip", 10);
        }
        return plugin.getConfigManager().getConfig().getInt("homes.max-homes-default", 3);
    }

    public enum SetHomeResult {
        SUCCESS, LIMIT_REACHED
    }

    public SetHomeResult setHome(Player player, String name, Location location) {
        PlayerData data = plugin.getPlayerManager().getPlayerData(player);
        if (data.getHome(name) == null && data.getHomes().size() >= getHomeLimit(player)) {
            return SetHomeResult.LIMIT_REACHED;
        }
        data.addHome(new Home(name, location));
        return SetHomeResult.SUCCESS;
    }

    public boolean deleteHome(Player player, String name) {
        PlayerData data = plugin.getPlayerManager().getPlayerData(player);
        if (data.getHome(name) == null) {
            return false;
        }
        data.removeHome(name);
        return true;
    }

    public Home getHome(Player player, String name) {
        PlayerData data = plugin.getPlayerManager().getPlayerData(player);
        return data.getHome(name);
    }
}
