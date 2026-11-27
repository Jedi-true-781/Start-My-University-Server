package smp.core;

import org.bukkit.command.PluginCommand;
import org.bukkit.configuration.file.YamlConfiguration;
import org.bukkit.plugin.java.JavaPlugin;
import smp.commands.CommandBase;
import smp.commands.HomeCommand;
import smp.commands.NavigationCommand;
import smp.database.DatabaseManager;
import smp.homes.HomeRepository;
import smp.homes.HomeService;
import smp.listeners.TeleportProtectionListener;
import smp.teleport.CombatTagTracker;
import smp.teleport.TeleportService;
import smp.teleport.TeleportSettings;

import java.io.File;
import java.sql.SQLException;
import java.util.logging.Level;

/**
 * Main entry point for the CustomSMPCore plugin. Owns the lifecycle of
 * every manager/service and wires them into listeners and commands.
 * Phase 1 only proved the build pipeline; Phase 3/4 adds the first real
 * infrastructure (database, teleport engine) and the first real
 * player-facing feature built on top of it (private homes).
 */
public class CustomSMPCore extends JavaPlugin {

    private DatabaseManager databaseManager;
    private YamlConfiguration messages;
    private CombatTagTracker combatTagTracker;
    private TeleportService teleportService;
    private HomeService homeService;

    @Override
    public void onLoad() {
        getLogger().info("CustomSMPCore loading...");
    }

    @Override
    public void onEnable() {
        saveDefaultConfig();
        loadMessages();

        if (!initializeDatabase()) {
            // Fail loudly rather than run with broken persistence - every
            // feature in this plugin (homes now, warps/clans/economy
            // later) depends on the database being available.
            getLogger().severe("Disabling CustomSMPCore because the database could not be initialized.");
            getServer().getPluginManager().disablePlugin(this);
            return;
        }

        TeleportSettings teleportSettings = loadTeleportSettings();
        combatTagTracker = new CombatTagTracker(teleportSettings.getCombatTagDurationSeconds() * 1000L);
        teleportService = new TeleportService(this, teleportSettings, combatTagTracker);

        HomeRepository homeRepository = new HomeRepository(databaseManager);
        homeService = new HomeService(homeRepository, loadMaxHomes());

        registerListeners();
        registerCommands();

        getLogger().info("CustomSMPCore enabled successfully. Phase 3/4 checkpoint: database + teleport engine + private homes are wired up.");
    }

    @Override
    public void onDisable() {
        if (databaseManager != null) {
            databaseManager.close();
        }
        getLogger().info("CustomSMPCore disabling, see you next time.");
    }

    private boolean initializeDatabase() {
        try {
            File databaseFile = new File(getDataFolder(), "smp-data.db");
            databaseManager = new DatabaseManager(databaseFile, getLogger());
            databaseManager.initialize();
            return true;
        } catch (SQLException e) {
            getLogger().log(Level.SEVERE, "Failed to initialize the database", e);
            return false;
        }
    }

    private TeleportSettings loadTeleportSettings() {
        File file = new File(getDataFolder(), "teleportation.yml");
        if (!file.exists()) {
            saveResource("teleportation.yml", false);
        }
        YamlConfiguration config = YamlConfiguration.loadConfiguration(file);
        return new TeleportSettings(
                config.getInt("countdown-seconds", 5),
                config.getBoolean("cancel-on-move", true),
                config.getBoolean("cancel-on-damage", true),
                config.getInt("combat-tag-seconds", 15),
                config.getInt("random-teleport.radius-blocks", 5000),
                config.getInt("random-teleport.max-attempts", 20));
    }

    private int loadMaxHomes() {
        File file = new File(getDataFolder(), "homes.yml");
        if (!file.exists()) {
            saveResource("homes.yml", false);
        }
        YamlConfiguration config = YamlConfiguration.loadConfiguration(file);
        return config.getInt("max-homes", 0);
    }

    private void loadMessages() {
        File file = new File(getDataFolder(), "messages.yml");
        if (!file.exists()) {
            saveResource("messages.yml", false);
        }
        messages = YamlConfiguration.loadConfiguration(file);
    }

    /** Fully colorized, ready-to-send message, or a visible placeholder if the key is missing. */
    public String getMessage(String path) {
        return Text.colorize(getRawMessage(path));
    }

    /**
     * The message template exactly as written in messages.yml, not yet
     * colorized - use this with {@link Text#replace} when the message
     * has {placeholder}s to fill in before colorizing.
     */
    public String getRawMessage(String path) {
        return messages.getString(path, "&cMissing message: " + path);
    }

    private void registerListeners() {
        getServer().getPluginManager().registerEvents(
                new TeleportProtectionListener(teleportService, combatTagTracker), this);
    }

    private void registerCommands() {
        HomeCommand homeCommand = new HomeCommand(this, homeService, teleportService);
        setExecutor("sethome", homeCommand);
        setExecutor("home", homeCommand);
        setExecutor("homes", homeCommand);
        setExecutor("delhome", homeCommand);
        setExecutor("renamehome", homeCommand);
        setExecutor("movehome", homeCommand);

        NavigationCommand navigationCommand = new NavigationCommand(this, teleportService);
        setExecutor("spawn", navigationCommand);
        setExecutor("hub", navigationCommand);
        setExecutor("lobby", navigationCommand);
        setExecutor("smp", navigationCommand);
        setExecutor("back", navigationCommand);
        setExecutor("rtp", navigationCommand);
    }

    private void setExecutor(String name, CommandBase executor) {
        PluginCommand command = getCommand(name);
        if (command == null) {
            getLogger().warning("Command '" + name + "' is missing from plugin.yml - skipping registration.");
            return;
        }
        command.setExecutor(executor);
        command.setTabCompleter(executor);
    }

    public DatabaseManager getDatabaseManager() {
        return databaseManager;
    }

    public HomeService getHomeService() {
        return homeService;
    }

    public TeleportService getTeleportService() {
        return teleportService;
    }

    public CombatTagTracker getCombatTagTracker() {
        return combatTagTracker;
    }
}
