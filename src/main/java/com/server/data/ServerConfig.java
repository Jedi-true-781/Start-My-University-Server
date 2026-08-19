package com.server.data;

import org.bukkit.configuration.file.FileConfiguration;

/**
 * Typed snapshot of the server-related section of config.yml, refreshed on
 * every config (re)load so command/listener code never has to touch raw
 * ConfigurationSection lookups directly.
 */
public class ServerConfig {

    private String serverName;
    private String motd;
    private int port;
    private String difficulty;
    private String gamemode;
    private int maxPlayers;
    private boolean pvpEnabled;
    private int spawnProtectionRadius;
    private int viewDistance;
    private boolean whitelistEnabled;
    private boolean onlineMode;

    public void load(FileConfiguration config) {
        serverName = config.getString("server.name", "Minecraft Server");
        motd = config.getString("server.motd", "A Minecraft Server");
        port = config.getInt("server.port", 25565);
        difficulty = config.getString("server.difficulty", "NORMAL");
        gamemode = config.getString("server.gamemode", "SURVIVAL");
        maxPlayers = config.getInt("server.max-players", 20);
        pvpEnabled = config.getBoolean("server.pvp-enabled", true);
        spawnProtectionRadius = config.getInt("server.spawn-protection-radius", 16);
        viewDistance = config.getInt("server.view-distance", 10);
        whitelistEnabled = config.getBoolean("server.whitelist-enabled", false);
        onlineMode = config.getBoolean("server.online-mode", true);
    }

    public String getServerName() {
        return serverName;
    }

    public String getMotd() {
        return motd;
    }

    public int getPort() {
        return port;
    }

    public String getDifficulty() {
        return difficulty;
    }

    public String getGamemode() {
        return gamemode;
    }

    public int getMaxPlayers() {
        return maxPlayers;
    }

    public boolean isPvpEnabled() {
        return pvpEnabled;
    }

    public int getSpawnProtectionRadius() {
        return spawnProtectionRadius;
    }

    public int getViewDistance() {
        return viewDistance;
    }

    public boolean isWhitelistEnabled() {
        return whitelistEnabled;
    }

    public boolean isOnlineMode() {
        return onlineMode;
    }
}
