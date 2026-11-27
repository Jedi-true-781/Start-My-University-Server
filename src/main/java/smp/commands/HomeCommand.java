package smp.commands;

import org.bukkit.Bukkit;
import org.bukkit.Location;
import org.bukkit.World;
import org.bukkit.command.CommandSender;
import org.bukkit.entity.Player;
import smp.core.CustomSMPCore;
import smp.core.Text;
import smp.homes.Home;
import smp.homes.HomeLocation;
import smp.homes.HomeService;
import smp.teleport.TeleportService;

import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.logging.Level;

/**
 * Handles /sethome, /home, /homes, /delhome, /renamehome, and /movehome.
 * Converts between the Bukkit-independent {@link HomeLocation} used by
 * smp.homes and real org.bukkit.Location, which is the only reason this
 * class needs the Bukkit API at all - the actual home logic lives in
 * {@link HomeService} and is unit tested there. Bukkit-glue; reviewed by
 * hand (see SafeLocationFinder's note - same reasoning applies here).
 */
public class HomeCommand extends CommandBase {

    private final HomeService homeService;
    private final TeleportService teleportService;

    public HomeCommand(CustomSMPCore plugin, HomeService homeService, TeleportService teleportService) {
        super(plugin, true);
        this.homeService = homeService;
        this.teleportService = teleportService;
    }

    @Override
    protected void execute(CommandSender sender, String label, String[] args) {
        Player player = asPlayer(sender);
        try {
            switch (label.toLowerCase()) {
                case "sethome":
                    handleSetHome(player, args);
                    break;
                case "home":
                    handleHome(player, args);
                    break;
                case "homes":
                    handleListHomes(player);
                    break;
                case "delhome":
                    handleDelHome(player, args);
                    break;
                case "renamehome":
                    handleRenameHome(player, args);
                    break;
                case "movehome":
                    handleMoveHome(player, args);
                    break;
                default:
                    break;
            }
        } catch (SQLException e) {
            plugin.getLogger().log(Level.SEVERE, "Database error handling /" + label + " for " + player.getName(), e);
            player.sendMessage(Text.colorize("&cSomething went wrong reading your home data - please tell an admin."));
        }
    }

    private void handleSetHome(Player player, String[] args) throws SQLException {
        String name = args.length > 0 ? args[0] : "home";
        HomeService.Result result = homeService.setHome(player.getUniqueId(), name, toHomeLocation(player.getLocation()));
        switch (result) {
            case CREATED:
                player.sendMessage(Text.replace(plugin.getRawMessage("homes.created"), "home", name));
                break;
            case UPDATED_EXISTING:
                player.sendMessage(Text.replace(plugin.getRawMessage("homes.moved"), "home", name));
                break;
            case INVALID_NAME:
                player.sendMessage(plugin.getMessage("homes.invalid-name"));
                break;
            case LIMIT_REACHED:
                player.sendMessage(plugin.getMessage("homes.limit-reached"));
                break;
            default:
                break;
        }
    }

    private void handleHome(Player player, String[] args) throws SQLException {
        List<Home> homes = homeService.list(player.getUniqueId());
        if (homes.isEmpty()) {
            player.sendMessage(plugin.getMessage("homes.none-set"));
            return;
        }

        String name;
        if (args.length > 0) {
            name = args[0];
        } else if (homes.size() == 1) {
            name = homes.get(0).getName();
        } else {
            player.sendMessage(plugin.getMessage("homes.specify-name"));
            return;
        }

        var found = homeService.find(player.getUniqueId(), name);
        if (found.isEmpty()) {
            player.sendMessage(Text.replace(plugin.getRawMessage("homes.not-found"), "home", name));
            return;
        }

        Location destination = toBukkitLocation(found.get().getLocation());
        if (destination == null) {
            player.sendMessage(plugin.getMessage("homes.world-not-loaded"));
            return;
        }

        String finalName = found.get().getName();
        TeleportService.StartResult result = teleportService.startTeleport(
                player,
                destination,
                () -> player.sendMessage(plugin.getMessage("homes.teleporting")),
                () -> player.sendMessage(Text.replace(plugin.getRawMessage("homes.teleported"), "home", finalName)));

        if (result == TeleportService.StartResult.IN_COMBAT) {
            player.sendMessage(plugin.getMessage("homes.in-combat"));
        } else if (result == TeleportService.StartResult.UNSAFE_DESTINATION) {
            player.sendMessage(plugin.getMessage("homes.unsafe"));
        }
    }

    private void handleListHomes(Player player) throws SQLException {
        List<Home> homes = homeService.list(player.getUniqueId());
        if (homes.isEmpty()) {
            player.sendMessage(plugin.getMessage("homes.none-set"));
            return;
        }
        List<String> names = new ArrayList<>();
        for (Home home : homes) {
            names.add(home.getName());
        }
        player.sendMessage(Text.replace(plugin.getRawMessage("homes.list"), "homes", String.join(", ", names)));
    }

    private void handleDelHome(Player player, String[] args) throws SQLException {
        if (args.length < 1) {
            player.sendMessage(plugin.getMessage("homes.delete-usage"));
            return;
        }
        boolean deleted = homeService.deleteHome(player.getUniqueId(), args[0]);
        if (deleted) {
            player.sendMessage(Text.replace(plugin.getRawMessage("homes.deleted"), "home", args[0]));
        } else {
            player.sendMessage(Text.replace(plugin.getRawMessage("homes.not-found"), "home", args[0]));
        }
    }

    private void handleRenameHome(Player player, String[] args) throws SQLException {
        if (args.length < 2) {
            player.sendMessage(plugin.getMessage("homes.rename-usage"));
            return;
        }
        HomeService.Result result = homeService.renameHome(player.getUniqueId(), args[0], args[1]);
        switch (result) {
            case UPDATED_EXISTING:
                player.sendMessage(Text.replace(plugin.getRawMessage("homes.renamed"), "old", args[0], "new", args[1]));
                break;
            case NOT_FOUND:
                player.sendMessage(Text.replace(plugin.getRawMessage("homes.not-found"), "home", args[0]));
                break;
            case NAME_TAKEN:
                player.sendMessage(Text.replace(plugin.getRawMessage("homes.name-taken"), "home", args[1]));
                break;
            case INVALID_NAME:
                player.sendMessage(plugin.getMessage("homes.invalid-name"));
                break;
            default:
                break;
        }
    }

    private void handleMoveHome(Player player, String[] args) throws SQLException {
        if (args.length < 1) {
            player.sendMessage(plugin.getMessage("homes.move-usage"));
            return;
        }
        HomeService.Result result = homeService.moveHome(player.getUniqueId(), args[0], toHomeLocation(player.getLocation()));
        if (result == HomeService.Result.UPDATED_EXISTING) {
            player.sendMessage(Text.replace(plugin.getRawMessage("homes.move-updated"), "home", args[0]));
        } else {
            player.sendMessage(Text.replace(plugin.getRawMessage("homes.not-found"), "home", args[0]));
        }
    }

    private HomeLocation toHomeLocation(Location location) {
        return new HomeLocation(location.getWorld().getName(), location.getX(), location.getY(), location.getZ(),
                location.getYaw(), location.getPitch());
    }

    private Location toBukkitLocation(HomeLocation homeLocation) {
        World world = Bukkit.getWorld(homeLocation.getWorld());
        if (world == null) {
            return null;
        }
        return new Location(world, homeLocation.getX(), homeLocation.getY(), homeLocation.getZ(),
                homeLocation.getYaw(), homeLocation.getPitch());
    }

    @Override
    protected List<String> tabComplete(CommandSender sender, String label, String[] args) {
        if (args.length != 1 || !(sender instanceof Player player)) {
            return super.tabComplete(sender, label, args);
        }
        try {
            List<String> names = new ArrayList<>();
            String partial = args[0].toLowerCase();
            for (Home home : homeService.list(player.getUniqueId())) {
                if (home.getName().toLowerCase().startsWith(partial)) {
                    names.add(home.getName());
                }
            }
            return names;
        } catch (SQLException e) {
            return super.tabComplete(sender, label, args);
        }
    }
}
