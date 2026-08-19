package com.server.listeners;

import com.server.ServerPlugin;
import com.server.data.PlayerData;
import com.server.utils.ColorUtil;
import org.bukkit.event.EventHandler;
import org.bukkit.event.EventPriority;
import org.bukkit.event.Listener;
import org.bukkit.event.player.AsyncPlayerPreLoginEvent;
import org.bukkit.event.player.PlayerJoinEvent;
import org.bukkit.event.player.PlayerMoveEvent;
import org.bukkit.event.player.PlayerQuitEvent;
import org.bukkit.event.player.PlayerRespawnEvent;
import org.bukkit.scoreboard.DisplaySlot;
import org.bukkit.scoreboard.Objective;
import org.bukkit.scoreboard.Score;
import org.bukkit.scoreboard.Scoreboard;

import java.util.logging.Level;

/**
 * Handles the player lifecycle: ban enforcement on login, data load/save on
 * join/quit, respawn point resolution, join/quit broadcast messages, and a
 * simple tracking scoreboard.
 */
public class PlayerListener implements Listener {

    private final ServerPlugin plugin;

    public PlayerListener(ServerPlugin plugin) {
        this.plugin = plugin;
    }

    @EventHandler(priority = EventPriority.HIGH)
    public void onPreLogin(AsyncPlayerPreLoginEvent event) {
        if (plugin.getModerationManager().isBanned(event.getUniqueId(), event.getName())) {
            PlayerData data = plugin.getPlayerManager().loadOffline(event.getUniqueId(), event.getName());
            String reason = data.getBanReason() != null ? data.getBanReason() : "No reason specified";
            String message = ColorUtil.replacePlaceholders(
                    plugin.getConfigManager().getRawMessage("moderation.you-are-banned"), "reason", reason);
            event.disallow(AsyncPlayerPreLoginEvent.Result.KICK_BANNED, message);
        }
    }

    @EventHandler(priority = EventPriority.MONITOR)
    public void onJoin(PlayerJoinEvent event) {
        boolean firstJoin = !event.getPlayer().hasPlayedBefore();
        plugin.getPlayerManager().loadPlayer(event.getPlayer());

        if (plugin.getEconomyManager().isEnabled()) {
            PlayerData data = plugin.getPlayerManager().getPlayerData(event.getPlayer());
            if (firstJoin) {
                data.setBalance(plugin.getEconomyManager().getStartingBalance());
            }
        }

        String joinMessage = ColorUtil.replacePlaceholders(
                plugin.getConfigManager().getRawMessage("join-quit.join"), "player", event.getPlayer().getName());
        event.setJoinMessage(joinMessage);

        if (firstJoin) {
            plugin.getServer().broadcastMessage(ColorUtil.replacePlaceholders(
                    plugin.getConfigManager().getRawMessage("join-quit.first-join"),
                    "player", event.getPlayer().getName()));
        }

        updateScoreboard(event.getPlayer());

        if (plugin.getConfigManager().getConfig().getBoolean("logging.log-player-actions", true)) {
            plugin.getLogger().log(Level.INFO, event.getPlayer().getName() + " joined ("
                    + event.getPlayer().getUniqueId() + ")");
        }
    }

    @EventHandler(priority = EventPriority.MONITOR)
    public void onQuit(PlayerQuitEvent event) {
        String quitMessage = ColorUtil.replacePlaceholders(
                plugin.getConfigManager().getRawMessage("join-quit.quit"), "player", event.getPlayer().getName());
        event.setQuitMessage(quitMessage);

        plugin.getPlayerManager().unloadPlayer(event.getPlayer());
    }

    @EventHandler
    public void onRespawn(PlayerRespawnEvent event) {
        PlayerData data = plugin.getPlayerManager().getPlayerData(event.getPlayer());
        if (data != null && data.getRespawnPoint() != null) {
            event.setRespawnLocation(data.getRespawnPoint());
        }
    }

    @EventHandler
    public void onMove(PlayerMoveEvent event) {
        if (event.getTo() == null) {
            return;
        }
        if (plugin.getTeleportManager().hasPendingTeleport(event.getPlayer())) {
            plugin.getTeleportManager().cancelIfMoved(event.getPlayer(), event.getFrom(), event.getTo());
        }
    }

    private void updateScoreboard(org.bukkit.entity.Player player) {
        Scoreboard scoreboard = plugin.getServer().getScoreboardManager().getNewScoreboard();
        Objective objective = scoreboard.registerNewObjective("serverinfo", "dummy");
        objective.setDisplayName(ColorUtil.colorize("&b" + plugin.getConfigManager().getServerConfig().getServerName()));
        objective.setDisplaySlot(DisplaySlot.SIDEBAR);

        Score online = objective.getScore(ColorUtil.colorize("&fOnline: &a" + plugin.getServer().getOnlinePlayers().size()));
        online.setScore(2);

        Score balance = objective.getScore(ColorUtil.colorize("&fBalance: &a"
                + plugin.getEconomyManager().formatCurrency(plugin.getEconomyManager().getBalance(player.getUniqueId()))));
        balance.setScore(1);

        player.setScoreboard(scoreboard);
    }
}
