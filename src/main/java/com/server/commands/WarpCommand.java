package com.server.commands;

import com.server.ServerPlugin;
import com.server.data.Warp;
import com.server.utils.ColorUtil;
import org.bukkit.command.CommandSender;
import org.bukkit.entity.Player;

import java.util.ArrayList;
import java.util.List;

/**
 * Handles /warp, /setwarp, /delwarp and /warps.
 */
public class WarpCommand extends CommandBase {

    public WarpCommand(ServerPlugin plugin) {
        super(plugin, null, true);
    }

    @Override
    protected void execute(CommandSender sender, String label, String[] args) {
        Player player = asPlayer(sender);

        switch (label.toLowerCase()) {
            case "warp":
                handleWarp(player, args);
                break;
            case "setwarp":
                handleSetWarp(player, args);
                break;
            case "delwarp":
                handleDelWarp(player, args);
                break;
            case "warps":
                handleList(player);
                break;
            default:
                break;
        }
    }

    private void handleWarp(Player player, String[] args) {
        if (args.length < 1) {
            sendUsage(player, "/warp <name>");
            return;
        }
        Warp warp = plugin.getWarpManager().getWarp(args[0]);
        if (warp == null) {
            player.sendMessage(ColorUtil.replacePlaceholders(
                    plugin.getConfigManager().getMessage("warps.not-found"), "warp", args[0]));
            return;
        }
        plugin.getTeleportManager().teleportWithWarmup(player, warp.getLocation(), () ->
                player.sendMessage(ColorUtil.replacePlaceholders(
                        plugin.getConfigManager().getMessage("warps.teleported"), "warp", warp.getName())));
    }

    private void handleSetWarp(Player player, String[] args) {
        if (args.length < 1) {
            sendUsage(player, "/setwarp <name>");
            return;
        }
        plugin.getWarpManager().setWarp(args[0], player.getLocation());
        player.sendMessage(ColorUtil.replacePlaceholders(
                plugin.getConfigManager().getMessage("warps.set"), "warp", args[0]));
    }

    private void handleDelWarp(Player player, String[] args) {
        if (args.length < 1) {
            sendUsage(player, "/delwarp <name>");
            return;
        }
        if (!plugin.getWarpManager().deleteWarp(args[0])) {
            player.sendMessage(ColorUtil.replacePlaceholders(
                    plugin.getConfigManager().getMessage("warps.not-found"), "warp", args[0]));
            return;
        }
        player.sendMessage(ColorUtil.replacePlaceholders(
                plugin.getConfigManager().getMessage("warps.deleted"), "warp", args[0]));
    }

    private void handleList(Player player) {
        if (plugin.getWarpManager().getWarps().isEmpty()) {
            player.sendMessage(plugin.getConfigManager().getMessage("warps.no-warps"));
            return;
        }
        String list = String.join(", ", plugin.getWarpManager().getWarps().keySet());
        player.sendMessage(ColorUtil.replacePlaceholders(
                plugin.getConfigManager().getMessage("warps.list"), "warps", list));
    }

    @Override
    protected List<String> tabComplete(CommandSender sender, String label, String[] args) {
        if (args.length == 1 && ("warp".equalsIgnoreCase(label) || "delwarp".equalsIgnoreCase(label))) {
            String partial = args[0].toLowerCase();
            List<String> names = new ArrayList<>();
            for (String warp : plugin.getWarpManager().getWarps().keySet()) {
                if (warp.toLowerCase().startsWith(partial)) {
                    names.add(warp);
                }
            }
            return names;
        }
        return super.tabComplete(sender, label, args);
    }
}
