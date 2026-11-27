package smp.database;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.logging.Logger;

/**
 * Creates tables on first run and applies incremental migrations on
 * upgrade, without ever deleting existing data. Add a new case (and a
 * new private method) here whenever the schema needs to change - never
 * edit an already-released migration, since that would skip applying
 * the change on servers that already ran it.
 */
public final class SchemaMigrator {

    // Bump this and add a matching case in applyMigration() whenever the
    // schema changes. Each version number may only ever be used once.
    private static final int CURRENT_VERSION = 1;

    private SchemaMigrator() {
    }

    public static void migrate(Connection connection, Logger logger) throws SQLException {
        try (Statement statement = connection.createStatement()) {
            statement.execute("CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL)");
        }

        int version = readVersion(connection);
        while (version < CURRENT_VERSION) {
            version++;
            applyMigration(connection, version);
            writeVersion(connection, version);
            logger.info("Database migrated to schema version " + version);
        }
    }

    private static int readVersion(Connection connection) throws SQLException {
        try (Statement statement = connection.createStatement();
             ResultSet rs = statement.executeQuery("SELECT version FROM schema_version LIMIT 1")) {
            if (rs.next()) {
                return rs.getInt("version");
            }
        }
        try (Statement statement = connection.createStatement()) {
            statement.execute("INSERT INTO schema_version (version) VALUES (0)");
        }
        return 0;
    }

    private static void writeVersion(Connection connection, int version) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement("UPDATE schema_version SET version = ?")) {
            statement.setInt(1, version);
            statement.executeUpdate();
        }
    }

    private static void applyMigration(Connection connection, int toVersion) throws SQLException {
        switch (toVersion) {
            case 1:
                applyVersion1(connection);
                break;
            default:
                throw new IllegalStateException("No migration defined for schema version " + toVersion);
        }
    }

    /** Phase 4: private homes. */
    private static void applyVersion1(Connection connection) throws SQLException {
        try (Statement statement = connection.createStatement()) {
            statement.execute(
                "CREATE TABLE IF NOT EXISTS homes (" +
                "  id INTEGER PRIMARY KEY AUTOINCREMENT," +
                "  owner_uuid TEXT NOT NULL," +
                "  name TEXT NOT NULL," +
                "  world TEXT NOT NULL," +
                "  x REAL NOT NULL," +
                "  y REAL NOT NULL," +
                "  z REAL NOT NULL," +
                "  yaw REAL NOT NULL," +
                "  pitch REAL NOT NULL," +
                "  created_at INTEGER NOT NULL," +
                "  UNIQUE(owner_uuid, name)" +
                ")"
            );
            statement.execute("CREATE INDEX IF NOT EXISTS idx_homes_owner ON homes(owner_uuid)");
        }
    }
}
