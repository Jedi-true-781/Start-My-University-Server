package com.server.managers;

import com.server.ServerPlugin;
import com.server.data.Home;
import com.server.data.PlayerData;
import com.server.utils.LocationUtil;
import org.bukkit.Location;
import org.bukkit.configuration.ConfigurationSection;
import org.bukkit.configuration.file.YamlConfiguration;

import java.io.File;
import java.io.IOException;
import java.util.UUID;
import java.util.logging.Level;

/**
 * File-based (YAML) implementation of {@link DataStore}. Each player is
 * stored as an individual file under plugins/ServerPlugin/playerdata/.
 */
public class FileDataStore implements DataStore {

    private final ServerPlugin plugin;
    private File playerDataFolder;

    public FileDataStore(ServerPlugin plugin) {
        this.plugin = plugin;
    }

    @Override
    public void init() {
        playerDataFolder = new File(plugin.getDataFolder(), "playerdata");
        if (!playerDataFolder.exists()) {
            playerDataFolder.mkdirs();
        }
    }

    private File fileFor(UUID uuid) {
        return new File(playerDataFolder, uuid.toString() + ".yml");
    }

    @Override
    public PlayerData load(UUID uuid, String fallbackName) {
        File file = fileFor(uuid);
        if (!file.exists()) {
            return new PlayerData(uuid, fallbackName);
        }

        YamlConfiguration yaml = YamlConfiguration.loadConfiguration(file);
        PlayerData data = new PlayerData(uuid, yaml.getString("last-known-name", fallbackName));

        Location lastLocation = LocationUtil.load(yaml.getConfigurationSection("last-location"));
        data.setLastLocation(lastLocation);

        Location respawn = LocationUtil.load(yaml.getConfigurationSection("respawn-point"));
        data.setRespawnPoint(respawn);

        data.setBalance(yaml.getDouble("balance", 0));

        ConfigurationSection homesSection = yaml.getConfigurationSection("homes");
        if (homesSection != null) {
            for (String homeName : homesSection.getKeys(false)) {
                Location loc = LocationUtil.load(homesSection.getConfigurationSection(homeName));
                if (loc != null) {
                    data.addHome(new Home(homeName, loc));
                }
            }
        }

        if (yaml.getBoolean("moderation.muted", false)) {
            long expiry = yaml.getLong("moderation.mute-expiry", 0);
            if (expiry == 0 || expiry > System.currentTimeMillis()) {
                data.mute(expiry == 0 ? 0 : expiry - System.currentTimeMillis(), yaml.getString("moderation.mute-reason", ""));
            }
        }
        if (yaml.getBoolean("moderation.banned", false)) {
            long expiry = yaml.getLong("moderation.ban-expiry", 0);
            if (expiry == 0 || expiry > System.currentTimeMillis()) {
                data.ban(expiry == 0 ? 0 : expiry - System.currentTimeMillis(), yaml.getString("moderation.ban-reason", ""));
            }
        }

        data.getStats().setJoins(yaml.getInt("stats.joins", 0));
        data.getStats().setBlocksBroken(yaml.getLong("stats.blocks-broken", 0));
        data.getStats().setBlocksPlaced(yaml.getLong("stats.blocks-placed", 0));
        data.getStats().setMobsKilled(yaml.getInt("stats.mobs-killed", 0));
        data.getStats().setDeaths(yaml.getInt("stats.deaths", 0));
        data.getStats().setPlayerKills(yaml.getInt("stats.player-kills", 0));
        data.getStats().setFirstJoin(yaml.getLong("stats.first-join", 0));
        data.getStats().setLastJoin(yaml.getLong("stats.last-join", 0));
        data.getStats().setLastQuit(yaml.getLong("stats.last-quit", 0));
        data.getStats().setTotalPlaytimeMillis(yaml.getLong("stats.total-playtime-millis", 0));

        return data;
    }

    @Override
    public void save(PlayerData data) {
        YamlConfiguration yaml = new YamlConfiguration();
        yaml.set("last-known-name", data.getLastKnownName());

        if (data.getLastLocation() != null) {
            LocationUtil.save(yaml.createSection("last-location"), data.getLastLocation());
        }
        if (data.getRespawnPoint() != null) {
            LocationUtil.save(yaml.createSection("respawn-point"), data.getRespawnPoint());
        }

        yaml.set("balance", data.getBalance());

        for (Home home : data.getHomes().values()) {
            LocationUtil.save(yaml.createSection("homes." + home.getName()), home.getLocation());
        }

        yaml.set("moderation.muted", data.isMuted());
        yaml.set("moderation.mute-reason", data.getMuteReason());
        yaml.set("moderation.mute-expiry", data.getMuteExpiry());
        yaml.set("moderation.banned", data.isBanned());
        yaml.set("moderation.ban-reason", data.getBanReason());
        yaml.set("moderation.ban-expiry", data.getBanExpiry());

        yaml.set("stats.joins", data.getStats().getJoins());
        yaml.set("stats.blocks-broken", data.getStats().getBlocksBroken());
        yaml.set("stats.blocks-placed", data.getStats().getBlocksPlaced());
        yaml.set("stats.mobs-killed", data.getStats().getMobsKilled());
        yaml.set("stats.deaths", data.getStats().getDeaths());
        yaml.set("stats.player-kills", data.getStats().getPlayerKills());
        yaml.set("stats.first-join", data.getStats().getFirstJoin());
        yaml.set("stats.last-join", data.getStats().getLastJoin());
        yaml.set("stats.last-quit", data.getStats().getLastQuit());
        yaml.set("stats.total-playtime-millis", data.getStats().getTotalPlaytimeMillis());

        try {
            yaml.save(fileFor(data.getUuid()));
        } catch (IOException e) {
            plugin.getLogger().log(Level.SEVERE, "Failed to save player data for " + data.getUuid(), e);
        }
    }

    @Override
    public void close() {
        // No persistent resources to release for file storage.
    }
}
