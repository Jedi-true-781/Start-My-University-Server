package com.server;

import com.server.commands.AdminCommand;
import com.server.commands.CommandBase;
import com.server.commands.EconomyCommand;
import com.server.commands.HomeCommand;
import com.server.commands.MessageCommand;
import com.server.commands.SpawnCommand;
import com.server.commands.TeleportCommand;
import com.server.commands.WarpCommand;
import com.server.listeners.BlockListener;
import com.server.listeners.ChatListener;
import com.server.listeners.DamageListener;
import com.server.listeners.PlayerListener;
import com.server.listeners.WorldListener;
import com.server.managers.ConfigManager;
import com.server.managers.DatabaseManager;
import com.server.managers.EconomyManager;
import com.server.managers.HomeManager;
import com.server.managers.ModerationManager;
import com.server.managers.PlayerManager;
import com.server.managers.TeleportManager;
import com.server.managers.WarpManager;
import com.server.utils.TpsMonitor;
import org.bukkit.command.PluginCommand;
import org.bukkit.plugin.java.JavaPlugin;

/**
 * Main plugin entry point. Owns the lifecycle of every manager, registers
 * listeners and command executors, and exposes manager accessors used
 * throughout the codebase instead of a static singleton.
 */
public class ServerPlugin extends JavaPlugin {

    private ConfigManager configManager;
    private DatabaseManager databaseManager;
    private PlayerManager playerManager;
    private WarpManager warpManager;
    private HomeManager homeManager;
    private EconomyManager economyManager;
    private TeleportManager teleportManager;
    private ModerationManager moderationManager;
    private TpsMonitor tpsMonitor;

    @Override
    public void onLoad() {
        getLogger().info("ServerPlugin loading...");
    }

    @Override
    public void onEnable() {
        long start = System.currentTimeMillis();

        configManager = new ConfigManager(this);
        configManager.load();

        databaseManager = new DatabaseManager(this);
        databaseManager.init();

        playerManager = new PlayerManager(this);
        warpManager = new WarpManager(this);
        warpManager.load();
        homeManager = new HomeManager(this);
        economyManager = new EconomyManager(this);
        teleportManager = new TeleportManager(this);
        moderationManager = new ModerationManager(this);

        registerListeners();
        registerCommands();

        playerManager.startAutosave();

        tpsMonitor = new TpsMonitor(this);
        tpsMonitor.start(configManager.getConfig().getDouble("performance.tps-warning-threshold", 18.0));

        getLogger().info("ServerPlugin enabled in " + (System.currentTimeMillis() - start) + "ms.");
    }

    @Override
    public void onDisable() {
        getLogger().info("ServerPlugin disabling, saving all data...");

        if (tpsMonitor != null) {
            tpsMonitor.stop();
        }
        if (playerManager != null) {
            playerManager.shutdown();
        }
        if (databaseManager != null) {
            databaseManager.shutdown();
        }

        getLogger().info("ServerPlugin disabled cleanly.");
    }

    private void registerListeners() {
        getServer().getPluginManager().registerEvents(new PlayerListener(this), this);
        getServer().getPluginManager().registerEvents(new BlockListener(this), this);
        getServer().getPluginManager().registerEvents(new ChatListener(this), this);
        getServer().getPluginManager().registerEvents(new DamageListener(this), this);
        getServer().getPluginManager().registerEvents(new WorldListener(this), this);
    }

    private void registerCommands() {
        TeleportCommand teleportCommand = new TeleportCommand(this);
        setExecutor("tpa", teleportCommand);
        setExecutor("tpaccept", teleportCommand);
        setExecutor("tpdeny", teleportCommand);

        HomeCommand homeCommand = new HomeCommand(this);
        setExecutor("home", homeCommand);
        setExecutor("sethome", homeCommand);
        setExecutor("delhome", homeCommand);

        WarpCommand warpCommand = new WarpCommand(this);
        setExecutor("warp", warpCommand);
        setExecutor("setwarp", warpCommand);
        setExecutor("delwarp", warpCommand);
        setExecutor("warps", warpCommand);

        AdminCommand adminCommand = new AdminCommand(this);
        setExecutor("ban", adminCommand);
        setExecutor("unban", adminCommand);
        setExecutor("kick", adminCommand);
        setExecutor("mute", adminCommand);
        setExecutor("unmute", adminCommand);
        setExecutor("broadcast", adminCommand);
        setExecutor("serverreload", adminCommand);

        setExecutor("msg", new MessageCommand(this));

        EconomyCommand economyCommand = new EconomyCommand(this);
        setExecutor("balance", economyCommand);
        setExecutor("pay", economyCommand);
        setExecutor("eco", economyCommand);

        SpawnCommand spawnCommand = new SpawnCommand(this);
        setExecutor("spawn", spawnCommand);
        setExecutor("setspawn", spawnCommand);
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

    public ConfigManager getConfigManager() {
        return configManager;
    }

    public DatabaseManager getDatabaseManager() {
        return databaseManager;
    }

    public PlayerManager getPlayerManager() {
        return playerManager;
    }

    public WarpManager getWarpManager() {
        return warpManager;
    }

    public HomeManager getHomeManager() {
        return homeManager;
    }

    public EconomyManager getEconomyManager() {
        return economyManager;
    }

    public TeleportManager getTeleportManager() {
        return teleportManager;
    }

    public ModerationManager getModerationManager() {
        return moderationManager;
    }

    public TpsMonitor getTpsMonitor() {
        return tpsMonitor;
    }
}
