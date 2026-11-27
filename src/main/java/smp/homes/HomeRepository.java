package smp.homes;

import smp.database.DatabaseManager;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

/**
 * Plain JDBC access to the "homes" table. Deliberately has no Bukkit
 * dependency so it can be unit tested against a real temporary SQLite
 * database. Name lookups are case-insensitive (done in Java, not SQL,
 * to avoid relying on SQLite collation edge cases) while the stored
 * name keeps the player's original casing for display.
 */
public class HomeRepository {

    private final DatabaseManager databaseManager;

    public HomeRepository(DatabaseManager databaseManager) {
        this.databaseManager = databaseManager;
    }

    public List<Home> findAllForOwner(UUID owner) throws SQLException {
        List<Home> homes = new ArrayList<>();
        String sql = "SELECT name, world, x, y, z, yaw, pitch FROM homes WHERE owner_uuid = ? ORDER BY name";
        Connection connection = databaseManager.getConnection();
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, owner.toString());
            try (ResultSet rs = statement.executeQuery()) {
                while (rs.next()) {
                    homes.add(mapRow(rs));
                }
            }
        }
        return homes;
    }

    public Optional<Home> find(UUID owner, String name) throws SQLException {
        String target = name.toLowerCase(Locale.ROOT);
        for (Home home : findAllForOwner(owner)) {
            if (home.getName().toLowerCase(Locale.ROOT).equals(target)) {
                return Optional.of(home);
            }
        }
        return Optional.empty();
    }

    public int countForOwner(UUID owner) throws SQLException {
        String sql = "SELECT COUNT(*) AS total FROM homes WHERE owner_uuid = ?";
        Connection connection = databaseManager.getConnection();
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, owner.toString());
            try (ResultSet rs = statement.executeQuery()) {
                rs.next();
                return rs.getInt("total");
            }
        }
    }

    /** Inserts a new home. Callers must check {@link #find} themselves first - this does not upsert. */
    public void insert(UUID owner, Home home) throws SQLException {
        String sql = "INSERT INTO homes (owner_uuid, name, world, x, y, z, yaw, pitch, created_at) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
        Connection connection = databaseManager.getConnection();
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            bindHome(statement, owner, home);
            statement.setLong(9, System.currentTimeMillis());
            statement.executeUpdate();
        }
    }

    /** Overwrites an existing home's location in place (used by /movehome). */
    public boolean updateLocation(UUID owner, String name, HomeLocation newLocation) throws SQLException {
        String sql = "UPDATE homes SET world = ?, x = ?, y = ?, z = ?, yaw = ?, pitch = ? " +
                "WHERE owner_uuid = ? AND LOWER(name) = LOWER(?)";
        Connection connection = databaseManager.getConnection();
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, newLocation.getWorld());
            statement.setDouble(2, newLocation.getX());
            statement.setDouble(3, newLocation.getY());
            statement.setDouble(4, newLocation.getZ());
            statement.setFloat(5, newLocation.getYaw());
            statement.setFloat(6, newLocation.getPitch());
            statement.setString(7, owner.toString());
            statement.setString(8, name);
            return statement.executeUpdate() > 0;
        }
    }

    public boolean rename(UUID owner, String oldName, String newName) throws SQLException {
        String sql = "UPDATE homes SET name = ? WHERE owner_uuid = ? AND LOWER(name) = LOWER(?)";
        Connection connection = databaseManager.getConnection();
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, newName);
            statement.setString(2, owner.toString());
            statement.setString(3, oldName);
            return statement.executeUpdate() > 0;
        }
    }

    public boolean delete(UUID owner, String name) throws SQLException {
        String sql = "DELETE FROM homes WHERE owner_uuid = ? AND LOWER(name) = LOWER(?)";
        Connection connection = databaseManager.getConnection();
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setString(1, owner.toString());
            statement.setString(2, name);
            return statement.executeUpdate() > 0;
        }
    }

    private void bindHome(PreparedStatement statement, UUID owner, Home home) throws SQLException {
        HomeLocation location = home.getLocation();
        statement.setString(1, owner.toString());
        statement.setString(2, home.getName());
        statement.setString(3, location.getWorld());
        statement.setDouble(4, location.getX());
        statement.setDouble(5, location.getY());
        statement.setDouble(6, location.getZ());
        statement.setFloat(7, location.getYaw());
        statement.setFloat(8, location.getPitch());
    }

    private Home mapRow(ResultSet rs) throws SQLException {
        HomeLocation location = new HomeLocation(
                rs.getString("world"), rs.getDouble("x"), rs.getDouble("y"), rs.getDouble("z"),
                rs.getFloat("yaw"), rs.getFloat("pitch"));
        return new Home(rs.getString("name"), location);
    }
}
