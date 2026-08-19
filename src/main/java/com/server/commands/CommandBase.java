package com.server.commands;

import com.server.ServerPlugin;
import com.server.utils.PermissionUtil;
import org.bukkit.command.Command;
import org.bukkit.command.CommandExecutor;
import org.bukkit.command.CommandSender;
import org.bukkit.command.TabCompleter;
import org.bukkit.entity.Player;

import java.util.Collections;
import java.util.List;

/**
 * Base class for all plugin commands: centralizes permission checking,
 * player-only enforcement and usage-message handling so individual command
 * classes only need to implement their actual behaviour.
 */
public abstract class CommandBase implements CommandExecutor, TabCompleter {

    protected final ServerPlugin plugin;
    private final String permission;
    private final boolean playerOnly;

    protected CommandBase(ServerPlugin plugin, String permission, boolean playerOnly) {
        this.plugin = plugin;
        this.permission = permission;
        this.playerOnly = playerOnly;
    }

    @Override
    public final boolean onCommand(CommandSender sender, Command command, String label, String[] args) {
        if (permission != null && !PermissionUtil.has(sender, permission)) {
            sender.sendMessage(plugin.getConfigManager().getMessage("general.no-permission"));
            return true;
        }
        if (playerOnly && !(sender instanceof Player)) {
            sender.sendMessage(plugin.getConfigManager().getMessage("general.player-only"));
            return true;
        }
        if (plugin.getConfigManager().getConfig().getBoolean("logging.log-commands", true)) {
            plugin.getLogger().info(sender.getName() + " executed /" + label + " "
                    + String.join(" ", args));
        }
        execute(sender, label, args);
        return true;
    }

    protected abstract void execute(CommandSender sender, String label, String[] args);

    @Override
    public final List<String> onTabComplete(CommandSender sender, Command command, String alias, String[] args) {
        return tabComplete(sender, alias, args);
    }

    protected List<String> tabComplete(CommandSender sender, String label, String[] args) {
        return Collections.emptyList();
    }

    protected Player asPlayer(CommandSender sender) {
        return (Player) sender;
    }

    protected void sendUsage(CommandSender sender, String usage) {
        sender.sendMessage(plugin.getConfigManager().getMessage("general.invalid-usage")
                .replace("{usage}", usage));
    }
}
