package com.server.commands;

import com.server.ServerPlugin;
import com.server.teleport.TeleportRequest;
import com.server.utils.ColorUtil;
import org.bukkit.Bukkit;
import org.bukkit.command.CommandSender;
import org.bukkit.entity.Player;

import java.util.ArrayList;
import java.util.List;

/**
 * Handles /tpa, /tpaccept and /tpdeny, dispatched by command label since
 * all three share the same request/accept/deny workflow.
 */
public class TeleportCommand extends CommandBase {

    public TeleportCommand(ServerPlugin plugin) {
        super(plugin, null, true);
    }

    @Override
    protected void execute(CommandSender sender, String label, String[] args) {
        Player player = asPlayer(sender);

        switch (label.toLowerCase()) {
            case "tpa":
                handleTpa(player, args);
                break;
            case "tpaccept":
                handleAccept(player);
                break;
            case "tpdeny":
                handleDeny(player);
                break;
            default:
                break;
        }
    }

    private void handleTpa(Player player, String[] args) {
        if (args.length < 1) {
            sendUsage(player, "/tpa <player>");
            return;
        }
        Player target = Bukkit.getPlayerExact(args[0]);
        if (target == null) {
            player.sendMessage(ColorUtil.replacePlaceholders(
                    plugin.getConfigManager().getMessage("general.player-not-found"), "player", args[0]));
            return;
        }
        if (target.equals(player)) {
            player.sendMessage(plugin.getConfigManager().getMessage("teleport.self-teleport"));
            return;
        }
        if (plugin.getTeleportManager().isOnCooldown(player)) {
            player.sendMessage(ColorUtil.replacePlaceholders(
                    plugin.getConfigManager().getMessage("teleport.cooldown"),
                    "seconds", String.valueOf(plugin.getTeleportManager().getRemainingCooldown(player))));
            return;
        }

        plugin.getTeleportManager().sendRequest(player, target);
        player.sendMessage(ColorUtil.replacePlaceholders(
                plugin.getConfigManager().getMessage("teleport.request-sent"), "player", target.getName()));
        target.sendMessage(ColorUtil.replacePlaceholders(
                plugin.getConfigManager().getMessage("teleport.request-received"), "player", player.getName()));
    }

    private void handleAccept(Player player) {
        TeleportRequest request = plugin.getTeleportManager().getPendingRequest(player.getUniqueId());
        if (request == null) {
            player.sendMessage(plugin.getConfigManager().getMessage("teleport.request-not-found"));
            return;
        }
        Player requester = Bukkit.getPlayer(request.getRequester());
        plugin.getTeleportManager().clearRequest(player.getUniqueId());

        if (requester == null || !requester.isOnline()) {
            player.sendMessage(plugin.getConfigManager().getMessage("teleport.request-not-found"));
            return;
        }

        player.sendMessage(plugin.getConfigManager().getMessage("teleport.request-accepted"));
        requester.sendMessage(ColorUtil.replacePlaceholders(
                plugin.getConfigManager().getMessage("teleport.request-accepted-other"), "player", player.getName()));

        plugin.getTeleportManager().teleportWithWarmup(requester, player.getLocation(), null);
    }

    private void handleDeny(Player player) {
        TeleportRequest request = plugin.getTeleportManager().getPendingRequest(player.getUniqueId());
        if (request == null) {
            player.sendMessage(plugin.getConfigManager().getMessage("teleport.request-not-found"));
            return;
        }
        Player requester = Bukkit.getPlayer(request.getRequester());
        plugin.getTeleportManager().clearRequest(player.getUniqueId());

        player.sendMessage(plugin.getConfigManager().getMessage("teleport.request-denied"));
        if (requester != null && requester.isOnline()) {
            requester.sendMessage(ColorUtil.replacePlaceholders(
                    plugin.getConfigManager().getMessage("teleport.request-denied-other"), "player", player.getName()));
        }
    }

    @Override
    protected List<String> tabComplete(CommandSender sender, String label, String[] args) {
        if ("tpa".equalsIgnoreCase(label) && args.length == 1) {
            String partial = args[0].toLowerCase();
            List<String> names = new ArrayList<>();
            for (Player p : Bukkit.getOnlinePlayers()) {
                if (p.getName().toLowerCase().startsWith(partial)) {
                    names.add(p.getName());
                }
            }
            return names;
        }
        return super.tabComplete(sender, label, args);
    }
}
