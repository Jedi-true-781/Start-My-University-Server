package com.server.commands;

import com.server.ServerPlugin;
import com.server.utils.ColorUtil;
import org.bukkit.Bukkit;
import org.bukkit.command.CommandSender;
import org.bukkit.entity.Player;

import java.util.ArrayList;
import java.util.List;

/**
 * Handles moderation and administrative commands: /ban, /unban, /kick,
 * /mute, /unmute, /broadcast and /serverreload.
 */
public class AdminCommand extends CommandBase {

    public AdminCommand(ServerPlugin plugin) {
        super(plugin, null, false);
    }

    @Override
    protected void execute(CommandSender sender, String label, String[] args) {
        switch (label.toLowerCase()) {
            case "ban":
                handleBan(sender, args);
                break;
            case "unban":
                handleUnban(sender, args);
                break;
            case "kick":
                handleKick(sender, args);
                break;
            case "mute":
                handleMute(sender, args);
                break;
            case "unmute":
                handleUnmute(sender, args);
                break;
            case "broadcast":
                handleBroadcast(sender, args);
                break;
            case "serverreload":
                handleReload(sender);
                break;
            default:
                break;
        }
    }

    private void handleBan(CommandSender sender, String[] args) {
        if (args.length < 1) {
            sendUsage(sender, "/ban <player> [reason]");
            return;
        }
        String reason = args.length > 1 ? String.join(" ", java.util.Arrays.copyOfRange(args, 1, args.length)) : "";
        if (!plugin.getModerationManager().ban(args[0], reason, 0)) {
            sender.sendMessage(ColorUtil.replacePlaceholders(
                    plugin.getConfigManager().getMessage("moderation.already-banned"), "player", args[0]));
            return;
        }
        sender.sendMessage(ColorUtil.replacePlaceholders(
                plugin.getConfigManager().getMessage("moderation.banned"), "player", args[0], "reason",
                reason.isEmpty() ? "No reason specified" : reason));

        Player online = Bukkit.getPlayerExact(args[0]);
        if (online != null) {
            online.kickPlayer(ColorUtil.replacePlaceholders(
                    plugin.getConfigManager().getRawMessage("moderation.you-are-banned"), "reason",
                    reason.isEmpty() ? "No reason specified" : reason));
        }
    }

    private void handleUnban(CommandSender sender, String[] args) {
        if (args.length < 1) {
            sendUsage(sender, "/unban <player>");
            return;
        }
        if (!plugin.getModerationManager().unban(args[0])) {
            sender.sendMessage(ColorUtil.replacePlaceholders(
                    plugin.getConfigManager().getMessage("moderation.not-banned"), "player", args[0]));
            return;
        }
        sender.sendMessage(ColorUtil.replacePlaceholders(
                plugin.getConfigManager().getMessage("moderation.unbanned"), "player", args[0]));
    }

    private void handleKick(CommandSender sender, String[] args) {
        if (args.length < 1) {
            sendUsage(sender, "/kick <player> [reason]");
            return;
        }
        Player target = Bukkit.getPlayerExact(args[0]);
        if (target == null) {
            sender.sendMessage(ColorUtil.replacePlaceholders(
                    plugin.getConfigManager().getMessage("general.player-not-found"), "player", args[0]));
            return;
        }
        String reason = args.length > 1
                ? String.join(" ", java.util.Arrays.copyOfRange(args, 1, args.length)) : "No reason specified";
        target.kickPlayer(ColorUtil.replacePlaceholders(
                plugin.getConfigManager().getRawMessage("moderation.kicked"), "player", target.getName(), "reason", reason));
        sender.sendMessage(ColorUtil.replacePlaceholders(
                plugin.getConfigManager().getMessage("moderation.kicked"), "player", target.getName(), "reason", reason));
    }

    private void handleMute(CommandSender sender, String[] args) {
        if (args.length < 1) {
            sendUsage(sender, "/mute <player> [duration] [reason]");
            return;
        }
        long duration = args.length > 1
                ? plugin.getModerationManager().parseDurationMillis(args[1])
                : plugin.getModerationManager().parseDurationMillis(null);
        int reasonStart = args.length > 1 ? 2 : 1;
        String reason = args.length > reasonStart
                ? String.join(" ", java.util.Arrays.copyOfRange(args, reasonStart, args.length)) : "";

        plugin.getModerationManager().mute(args[0], reason, duration);
        String durationLabel = duration <= 0 ? "permanently" : (duration / 60000) + " minute(s)";
        sender.sendMessage(ColorUtil.replacePlaceholders(
                plugin.getConfigManager().getMessage("moderation.muted"), "player", args[0],
                "duration", durationLabel, "reason", reason.isEmpty() ? "No reason specified" : reason));
    }

    private void handleUnmute(CommandSender sender, String[] args) {
        if (args.length < 1) {
            sendUsage(sender, "/unmute <player>");
            return;
        }
        if (!plugin.getModerationManager().unmute(args[0])) {
            sender.sendMessage(ColorUtil.colorize("&cThat player is not muted."));
            return;
        }
        sender.sendMessage(ColorUtil.replacePlaceholders(
                plugin.getConfigManager().getMessage("moderation.unmuted"), "player", args[0]));
    }

    private void handleBroadcast(CommandSender sender, String[] args) {
        if (args.length < 1) {
            sendUsage(sender, "/broadcast <message>");
            return;
        }
        String message = String.join(" ", args);
        Bukkit.broadcastMessage(ColorUtil.replacePlaceholders(
                plugin.getConfigManager().getRawMessage("broadcast.format"), "message", message));
    }

    private void handleReload(CommandSender sender) {
        plugin.getConfigManager().reload();
        plugin.getWarpManager().load();
        sender.sendMessage(plugin.getConfigManager().getMessage("general.reload-success"));
    }

    @Override
    protected List<String> tabComplete(CommandSender sender, String label, String[] args) {
        if (args.length == 1 && ("ban".equalsIgnoreCase(label) || "kick".equalsIgnoreCase(label)
                || "mute".equalsIgnoreCase(label) || "unban".equalsIgnoreCase(label) || "unmute".equalsIgnoreCase(label))) {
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
