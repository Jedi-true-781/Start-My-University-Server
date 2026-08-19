package com.server.commands;

import com.server.ServerPlugin;
import com.server.data.Home;
import com.server.data.PlayerData;
import com.server.managers.HomeManager;
import com.server.utils.ColorUtil;
import org.bukkit.command.CommandSender;
import org.bukkit.entity.Player;

import java.util.ArrayList;
import java.util.List;

/**
 * Handles /home, /sethome and /delhome.
 */
public class HomeCommand extends CommandBase {

    private static final String DEFAULT_HOME = "home";

    public HomeCommand(ServerPlugin plugin) {
        super(plugin, null, true);
    }

    @Override
    protected void execute(CommandSender sender, String label, String[] args) {
        Player player = asPlayer(sender);

        switch (label.toLowerCase()) {
            case "home":
                handleHome(player, args);
                break;
            case "sethome":
                handleSetHome(player, args);
                break;
            case "delhome":
                handleDelHome(player, args);
                break;
            default:
                break;
        }
    }

    private void handleHome(Player player, String[] args) {
        PlayerData data = plugin.getPlayerManager().getPlayerData(player);
        if (data.getHomes().isEmpty()) {
            player.sendMessage(plugin.getConfigManager().getMessage("homes.no-homes"));
            return;
        }
        String name = args.length > 0 ? args[0] : DEFAULT_HOME;
        Home home = data.getHome(name);
        if (home == null && args.length == 0 && data.getHomes().size() == 1) {
            home = data.getHomes().values().iterator().next();
        }
        if (home == null) {
            player.sendMessage(ColorUtil.replacePlaceholders(
                    plugin.getConfigManager().getMessage("homes.not-found"), "home", name));
            return;
        }
        Home finalHome = home;
        plugin.getTeleportManager().teleportWithWarmup(player, home.getLocation(), () ->
                player.sendMessage(ColorUtil.replacePlaceholders(
                        plugin.getConfigManager().getMessage("homes.teleported"), "home", finalHome.getName())));
    }

    private void handleSetHome(Player player, String[] args) {
        String name = args.length > 0 ? args[0] : DEFAULT_HOME;
        HomeManager.SetHomeResult result = plugin.getHomeManager().setHome(player, name, player.getLocation());
        if (result == HomeManager.SetHomeResult.LIMIT_REACHED) {
            player.sendMessage(ColorUtil.replacePlaceholders(
                    plugin.getConfigManager().getMessage("homes.limit-reached"),
                    "limit", String.valueOf(plugin.getHomeManager().getHomeLimit(player))));
            return;
        }
        player.sendMessage(ColorUtil.replacePlaceholders(
                plugin.getConfigManager().getMessage("homes.set"), "home", name));
    }

    private void handleDelHome(Player player, String[] args) {
        if (args.length < 1) {
            sendUsage(player, "/delhome <name>");
            return;
        }
        if (!plugin.getHomeManager().deleteHome(player, args[0])) {
            player.sendMessage(ColorUtil.replacePlaceholders(
                    plugin.getConfigManager().getMessage("homes.not-found"), "home", args[0]));
            return;
        }
        player.sendMessage(ColorUtil.replacePlaceholders(
                plugin.getConfigManager().getMessage("homes.deleted"), "home", args[0]));
    }

    @Override
    protected List<String> tabComplete(CommandSender sender, String label, String[] args) {
        if (args.length == 1 && sender instanceof Player) {
            PlayerData data = plugin.getPlayerManager().getPlayerData((Player) sender);
            if (data == null) {
                return super.tabComplete(sender, label, args);
            }
            List<String> names = new ArrayList<>();
            String partial = args[0].toLowerCase();
            for (String home : data.getHomes().keySet()) {
                if (home.startsWith(partial)) {
                    names.add(home);
                }
            }
            return names;
        }
        return super.tabComplete(sender, label, args);
    }
}
