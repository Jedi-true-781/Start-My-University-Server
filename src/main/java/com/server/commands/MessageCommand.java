package com.server.commands;

import com.server.ServerPlugin;
import com.server.utils.ColorUtil;
import org.bukkit.Bukkit;
import org.bukkit.command.CommandSender;
import org.bukkit.entity.Player;

import java.util.Arrays;

/**
 * Handles /msg (aliases /tell, /w) - private messages between players.
 */
public class MessageCommand extends CommandBase {

    public MessageCommand(ServerPlugin plugin) {
        super(plugin, null, true);
    }

    @Override
    protected void execute(CommandSender sender, String label, String[] args) {
        Player player = asPlayer(sender);
        if (args.length < 2) {
            sendUsage(player, "/msg <player> <message>");
            return;
        }

        Player target = Bukkit.getPlayerExact(args[0]);
        if (target == null || !target.isOnline()) {
            player.sendMessage(plugin.getConfigManager().getMessage("chat.msg-no-target"));
            return;
        }

        String message = String.join(" ", Arrays.copyOfRange(args, 1, args.length));

        player.sendMessage(ColorUtil.replacePlaceholders(
                plugin.getConfigManager().getRawMessage("chat.msg-format-sender"), "target", target.getName(),
                "message", message));
        target.sendMessage(ColorUtil.replacePlaceholders(
                plugin.getConfigManager().getRawMessage("chat.msg-format-receiver"), "sender", player.getName(),
                "message", message));
    }
}
