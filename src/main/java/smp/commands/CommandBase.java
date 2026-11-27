package smp.commands;

import org.bukkit.command.Command;
import org.bukkit.command.CommandExecutor;
import org.bukkit.command.CommandSender;
import org.bukkit.command.TabCompleter;
import org.bukkit.entity.Player;
import smp.core.CustomSMPCore;

import java.util.Collections;
import java.util.List;

/**
 * Base class for every command in this project: handles the
 * player-only check uniformly (permission checks are handled by Bukkit
 * itself from plugin.yml's declared "permission" field, so they are not
 * duplicated here). Bukkit-glue; reviewed by hand, same as CustomSMPCore
 * itself - there is no Bukkit API available in this sandbox to compile
 * or run this class against.
 */
public abstract class CommandBase implements CommandExecutor, TabCompleter {

    protected final CustomSMPCore plugin;
    private final boolean playerOnly;

    protected CommandBase(CustomSMPCore plugin, boolean playerOnly) {
        this.plugin = plugin;
        this.playerOnly = playerOnly;
    }

    @Override
    public final boolean onCommand(CommandSender sender, Command command, String label, String[] args) {
        if (playerOnly && !(sender instanceof Player)) {
            sender.sendMessage(plugin.getMessage("general.player-only"));
            return true;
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
}
