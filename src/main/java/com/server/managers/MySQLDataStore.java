package com.server.managers;

import com.server.ServerPlugin;
import com.server.data.Home;
import com.server.data.PlayerData;
import com.server.utils.LocationUtil;
import org.bukkit.Location;
import org.bukkit.configuration.ConfigurationSection;
import org.bukkit.configuration.file.YamlConfiguration;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.UUID;
import java.util.logging.Level;

/**
 * MySQL-backed implementation of {@link DataStore}, for servers that want a
 * shared, centralized data source (e.g. across a BungeeCord network).
 * Homes are stored as an embedded YAML blob for simplicity.
 */
public class MySQLDataStore implements DataStore {

    private static final String TABLE = "server_plugin_players";

    private final ServerPlugin plugin;
    private final String host;
    private final int port;
    private final String database;
    private final String username;
    private final String password;
    private final boolean useSsl;

    private Connection connection;

    public MySQLDataStore(ServerPlugin plugin) {
        this.plugin = plugin;
        YamlConfiguration config = plugin.getConfigManager().getConfig();
        this.host = config.getString("storage.mysql.host", "localhost");
        this.port = config.getInt("storage.mysql.port", 3306);
        this.database = config.getString("storage.mysql.database", "serverplugin");
        this.username = config.getString("storage.mysql.username", "root");
        this.password = config.getString("storage.mysql.password", "");
        this.useSsl = config.getBoolean("storage.mysql.use-ssl", false);
    }

    @Override
    public void init() {
        try {
            connect();
            try (PreparedStatement statement = connection.prepareStatement(
                    "CREATE TABLE IF NOT EXISTS " + TABLE + " (" +
                            "uuid VARCHAR(36) PRIMARY KEY," +
                            "last_known_name VARCHAR(16)," +
                            "last_location TEXT," +
                            "respawn_point TEXT," +
                            "balance DOUBLE DEFAULT 0," +
                            "homes_yaml LONGTEXT," +
                            "muted BOOLEAN DEFAULT FALSE," +
                            "mute_reason VARCHAR(255)," +
                            "mute_expiry BIGINT DEFAULT 0," +
                            "banned BOOLEAN DEFAULT FALSE," +
                            "ban_reason VARCHAR(255)," +
                            "ban_expiry BIGINT DEFAULT 0," +
                            "joins INT DEFAULT 0," +
                            "blocks_broken BIGINT DEFAULT 0," +
                            "blocks_placed BIGINT DEFAULT 0," +
                            "mobs_killed INT DEFAULT 0," +
                            "deaths INT DEFAULT 0," +
                            "player_kills INT DEFAULT 0," +
                            "first_join BIGINT DEFAULT 0," +
                            "last_join BIGINT DEFAULT 0," +
                            "last_quit BIGINT DEFAULT 0," +
                            "total_playtime_millis BIGINT DEFAULT 0" +
                            ")")) {
                statement.executeUpdate();
            }
        } catch (SQLException e) {
            plugin.getLogger().log(Level.SEVERE, "Failed to initialize MySQL data store", e);
        }
    }

    private void connect() throws SQLException {
        if (connection != null && isValid()) {
            return;
        }
        String url = String.format("jdbc:mysql://%s:%d/%s?useSSL=%s&autoReconnect=true&characterEncoding=utf8",
                host, port, database, useSsl);
        connection = DriverManager.getConnection(url, username, password);
    }

    private boolean isValid() {
        try {
            return connection != null && !connection.isClosed() && connection.isValid(2);
        } catch (SQLException e) {
            return false;
        }
    }

    private synchronized Connection getConnection() throws SQLException {
        connect();
        return connection;
    }

    @Override
    public PlayerData load(UUID uuid, String fallbackName) {
        try {
            Connection conn = getConnection();
            try (PreparedStatement statement = conn.prepareStatement(
                    "SELECT * FROM " + TABLE + " WHERE uuid = ?")) {
                statement.setString(1, uuid.toString());
                try (ResultSet rs = statement.executeQuery()) {
                    if (!rs.next()) {
                        return new PlayerData(uuid, fallbackName);
                    }
                    return mapRow(uuid, rs);
                }
            }
        } catch (SQLException e) {
            plugin.getLogger().log(Level.SEVERE, "Failed to load player data for " + uuid, e);
            return new PlayerData(uuid, fallbackName);
        }
    }

    private PlayerData mapRow(UUID uuid, ResultSet rs) throws SQLException {
        PlayerData data = new PlayerData(uuid, rs.getString("last_known_name"));

        String lastLocationRaw = rs.getString("last_location");
        if (lastLocationRaw != null && !lastLocationRaw.isEmpty()) {
            data.setLastLocation(LocationUtil.load(sectionFromString(lastLocationRaw)));
        }
        String respawnRaw = rs.getString("respawn_point");
        if (respawnRaw != null && !respawnRaw.isEmpty()) {
            data.setRespawnPoint(LocationUtil.load(sectionFromString(respawnRaw)));
        }

        data.setBalance(rs.getDouble("balance"));

        String homesYaml = rs.getString("homes_yaml");
        if (homesYaml != null && !homesYaml.isEmpty()) {
            YamlConfiguration homesConfig = new YamlConfiguration();
            try {
                homesConfig.loadFromString(homesYaml);
                for (String homeName : homesConfig.getKeys(false)) {
                    Location loc = LocationUtil.load(homesConfig.getConfigurationSection(homeName));
                    if (loc != null) {
                        data.addHome(new Home(homeName, loc));
                    }
                }
            } catch (org.bukkit.configuration.InvalidConfigurationException e) {
                plugin.getLogger().log(Level.WARNING, "Corrupt homes data for " + uuid, e);
            }
        }

        if (rs.getBoolean("muted")) {
            long expiry = rs.getLong("mute_expiry");
            if (expiry == 0 || expiry > System.currentTimeMillis()) {
                data.mute(expiry == 0 ? 0 : expiry - System.currentTimeMillis(), rs.getString("mute_reason"));
            }
        }
        if (rs.getBoolean("banned")) {
            long expiry = rs.getLong("ban_expiry");
            if (expiry == 0 || expiry > System.currentTimeMillis()) {
                data.ban(expiry == 0 ? 0 : expiry - System.currentTimeMillis(), rs.getString("ban_reason"));
            }
        }

        data.getStats().setJoins(rs.getInt("joins"));
        data.getStats().setBlocksBroken(rs.getLong("blocks_broken"));
        data.getStats().setBlocksPlaced(rs.getLong("blocks_placed"));
        data.getStats().setMobsKilled(rs.getInt("mobs_killed"));
        data.getStats().setDeaths(rs.getInt("deaths"));
        data.getStats().setPlayerKills(rs.getInt("player_kills"));
        data.getStats().setFirstJoin(rs.getLong("first_join"));
        data.getStats().setLastJoin(rs.getLong("last_join"));
        data.getStats().setLastQuit(rs.getLong("last_quit"));
        data.getStats().setTotalPlaytimeMillis(rs.getLong("total_playtime_millis"));

        return data;
    }

    private ConfigurationSection sectionFromString(String raw) {
        YamlConfiguration yaml = new YamlConfiguration();
        try {
            yaml.loadFromString(raw);
        } catch (org.bukkit.configuration.InvalidConfigurationException e) {
            return null;
        }
        return yaml;
    }

    private String sectionToString(Location location) {
        YamlConfiguration yaml = new YamlConfiguration();
        LocationUtil.save(yaml, location);
        return yaml.saveToString();
    }

    @Override
    public void save(PlayerData data) {
        try {
            Connection conn = getConnection();
            String upsert = "INSERT INTO " + TABLE + " (uuid, last_known_name, last_location, respawn_point, " +
                    "balance, homes_yaml, muted, mute_reason, mute_expiry, banned, ban_reason, ban_expiry, " +
                    "joins, blocks_broken, blocks_placed, mobs_killed, deaths, player_kills, first_join, " +
                    "last_join, last_quit, total_playtime_millis) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) " +
                    "ON DUPLICATE KEY UPDATE last_known_name=VALUES(last_known_name), last_location=VALUES(last_location), " +
                    "respawn_point=VALUES(respawn_point), balance=VALUES(balance), homes_yaml=VALUES(homes_yaml), " +
                    "muted=VALUES(muted), mute_reason=VALUES(mute_reason), mute_expiry=VALUES(mute_expiry), " +
                    "banned=VALUES(banned), ban_reason=VALUES(ban_reason), ban_expiry=VALUES(ban_expiry), " +
                    "joins=VALUES(joins), blocks_broken=VALUES(blocks_broken), blocks_placed=VALUES(blocks_placed), " +
                    "mobs_killed=VALUES(mobs_killed), deaths=VALUES(deaths), player_kills=VALUES(player_kills), " +
                    "first_join=VALUES(first_join), last_join=VALUES(last_join), last_quit=VALUES(last_quit), " +
                    "total_playtime_millis=VALUES(total_playtime_millis)";

            try (PreparedStatement statement = conn.prepareStatement(upsert)) {
                statement.setString(1, data.getUuid().toString());
                statement.setString(2, data.getLastKnownName());
                statement.setString(3, data.getLastLocation() != null ? sectionToString(data.getLastLocation()) : null);
                statement.setString(4, data.getRespawnPoint() != null ? sectionToString(data.getRespawnPoint()) : null);
                statement.setDouble(5, data.getBalance());

                YamlConfiguration homesConfig = new YamlConfiguration();
                for (Home home : data.getHomes().values()) {
                    LocationUtil.save(homesConfig.createSection(home.getName()), home.getLocation());
                }
                statement.setString(6, homesConfig.saveToString());

                statement.setBoolean(7, data.isMuted());
                statement.setString(8, data.getMuteReason());
                statement.setLong(9, data.getMuteExpiry());
                statement.setBoolean(10, data.isBanned());
                statement.setString(11, data.getBanReason());
                statement.setLong(12, data.getBanExpiry());

                statement.setInt(13, data.getStats().getJoins());
                statement.setLong(14, data.getStats().getBlocksBroken());
                statement.setLong(15, data.getStats().getBlocksPlaced());
                statement.setInt(16, data.getStats().getMobsKilled());
                statement.setInt(17, data.getStats().getDeaths());
                statement.setInt(18, data.getStats().getPlayerKills());
                statement.setLong(19, data.getStats().getFirstJoin());
                statement.setLong(20, data.getStats().getLastJoin());
                statement.setLong(21, data.getStats().getLastQuit());
                statement.setLong(22, data.getStats().getTotalPlaytimeMillis());

                statement.executeUpdate();
            }
        } catch (SQLException e) {
            plugin.getLogger().log(Level.SEVERE, "Failed to save player data for " + data.getUuid(), e);
        }
    }

    @Override
    public void close() {
        try {
            if (connection != null && !connection.isClosed()) {
                connection.close();
            }
        } catch (SQLException e) {
            plugin.getLogger().log(Level.WARNING, "Failed to close MySQL connection cleanly", e);
        }
    }
}
