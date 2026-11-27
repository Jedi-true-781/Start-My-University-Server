package smp.database;

import java.io.File;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.logging.Level;
import java.util.logging.Logger;

/**
 * Owns the single SQLite connection used by every repository in this
 * project (homes, warps, clans, leaderboards, ...). Deliberately has no
 * dependency on the Bukkit API - it just needs a file path and a logger -
 * so it can be unit tested against a real temporary SQLite file without
 * a running Minecraft server.
 */
public class DatabaseManager {

    private final File databaseFile;
    private final Logger logger;
    private Connection connection;

    public DatabaseManager(File databaseFile, Logger logger) {
        this.databaseFile = databaseFile;
        this.logger = logger;
    }

    /**
     * Opens the connection (if not already open) and runs any pending
     * schema migrations. Call this once during plugin startup.
     */
    public synchronized void initialize() throws SQLException {
        getConnection();
        SchemaMigrator.migrate(connection, logger);
    }

    public synchronized Connection getConnection() throws SQLException {
        if (connection == null || connection.isClosed()) {
            File parent = databaseFile.getParentFile();
            if (parent != null) {
                parent.mkdirs();
            }
            connection = DriverManager.getConnection("jdbc:sqlite:" + databaseFile.getAbsolutePath());
            try (Statement statement = connection.createStatement()) {
                statement.execute("PRAGMA foreign_keys = ON");
            }
        }
        return connection;
    }

    public synchronized void close() {
        try {
            if (connection != null && !connection.isClosed()) {
                connection.close();
            }
        } catch (SQLException e) {
            logger.log(Level.WARNING, "Failed to close database connection cleanly", e);
        }
    }
}
