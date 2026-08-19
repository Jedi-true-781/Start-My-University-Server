package com.server.listeners;

import com.server.ServerPlugin;
import com.server.data.PlayerData;
import com.server.utils.ColorUtil;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.EventPriority;
import org.bukkit.event.Listener;
import org.bukkit.event.player.AsyncPlayerChatEvent;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.List;

/**
 * Applies chat formatting, colour codes, a rank prefix, mute enforcement and
 * basic spam prevention (rate limiting + duplicate-message blocking).
 */
public class ChatListener implements Listener {

    private final ServerPlugin plugin;
    private final Map<UUID, List<Long>> recentMessageTimestamps = new ConcurrentHashMap<>();
    private final Map<UUID, String> lastMessage = new ConcurrentHashMap<>();
    private final Map<UUID, Long> lastMessageTime = new ConcurrentHashMap<>();

    public ChatListener(ServerPlugin plugin) {
        this.plugin = plugin;
    }

    @EventHandler(priority = EventPriority.NORMAL)
    public void onChat(AsyncPlayerChatEvent event) {
        Player player = event.getPlayer();
        PlayerData data = plugin.getPlayerManager().getPlayerData(player);

        if (data != null && data.isMuted()) {
            event.setCancelled(true);
            player.sendMessage(plugin.getConfigManager().getMessage("moderation.you-are-muted"));
            return;
        }

        if (plugin.getConfigManager().getConfig().getBoolean("chat.spam-prevention.enabled", true)
                && !player.hasPermission("serverplugin.bypass.spam")) {
            if (isSpam(player, event.getMessage())) {
                event.setCancelled(true);
                player.sendMessage(plugin.getConfigManager().getMessage("chat.spam-warning"));
                return;
            }
        }

        String message = event.getMessage();
        if (plugin.getConfigManager().getConfig().getBoolean("chat.color-codes-enabled", true)
                && player.hasPermission("serverplugin.chat.color")) {
            message = ColorUtil.colorize(message);
        }

        String prefix = resolvePrefix(player);
        String format = plugin.getConfigManager().getConfig().getString("chat.format",
                "&7[{world}] {prefix}{player}&7: &f{message}");
        // Escape stray '%' from inserted values since the format string is later
        // consumed by String.format(format, displayName, message) internally.
        format = format.replace("{world}", player.getWorld().getName().replace("%", "%%"))
                .replace("{prefix}", prefix.replace("%", "%%"))
                .replace("{player}", "%1$s")
                .replace("{message}", "%2$s");

        event.setFormat(ColorUtil.colorize(format));
        event.setMessage(message);
    }

    private String resolvePrefix(Player player) {
        if (player.hasPermission("serverplugin.admin")) {
            return "&c[Admin] &r";
        }
        if (player.hasPermission("serverplugin.setwarp")) {
            return "&9[Mod] &r";
        }
        return "";
    }

    private boolean isSpam(Player player, String message) {
        long now = System.currentTimeMillis();
        UUID uuid = player.getUniqueId();

        int duplicateWindow = plugin.getConfigManager().getConfig()
                .getInt("chat.spam-prevention.duplicate-message-block-seconds", 5);
        String previous = lastMessage.get(uuid);
        Long previousTime = lastMessageTime.get(uuid);
        if (previous != null && previous.equalsIgnoreCase(message) && previousTime != null
                && (now - previousTime) < duplicateWindow * 1000L) {
            return true;
        }
        lastMessage.put(uuid, message);
        lastMessageTime.put(uuid, now);

        int maxMessages = plugin.getConfigManager().getConfig()
                .getInt("chat.spam-prevention.max-messages-per-10-seconds", 5);
        List<Long> timestamps = recentMessageTimestamps.computeIfAbsent(uuid, k -> new CopyOnWriteArrayList<>());
        timestamps.removeIf(timestamp -> now - timestamp > 10_000L);
        if (timestamps.size() >= maxMessages) {
            return true;
        }
        timestamps.add(now);
        return false;
    }
}
