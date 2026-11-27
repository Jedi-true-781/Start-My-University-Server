package smp.database;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.File;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.logging.Logger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SchemaMigratorTest {

    @Test
    void migrateCreatesHomesTableAndRecordsVersion(@TempDir File tempDir) throws Exception {
        DatabaseManager db = new DatabaseManager(new File(tempDir, "test.db"), Logger.getAnonymousLogger());
        db.initialize();

        Connection connection = db.getConnection();

        try (Statement statement = connection.createStatement();
             ResultSet rs = statement.executeQuery("SELECT version FROM schema_version")) {
            assertTrue(rs.next());
            assertEquals(1, rs.getInt("version"));
        }

        try (Statement statement = connection.createStatement();
             ResultSet rs = statement.executeQuery(
                     "SELECT name FROM sqlite_master WHERE type='table' AND name='homes'")) {
            assertTrue(rs.next(), "homes table should exist after migration");
        }

        db.close();
    }

    @Test
    void migratingTwiceIsSafeAndDoesNotError(@TempDir File tempDir) throws Exception {
        File dbFile = new File(tempDir, "test.db");
        DatabaseManager db = new DatabaseManager(dbFile, Logger.getAnonymousLogger());
        db.initialize();
        db.close();

        // Simulates a server restart: re-opening and re-migrating an
        // already-up-to-date database must not fail or duplicate data.
        DatabaseManager db2 = new DatabaseManager(dbFile, Logger.getAnonymousLogger());
        db2.initialize();

        try (Statement statement = db2.getConnection().createStatement();
             ResultSet rs = statement.executeQuery("SELECT COUNT(*) AS total FROM schema_version")) {
            rs.next();
            assertEquals(1, rs.getInt("total"), "schema_version should still have exactly one row");
        }

        db2.close();
    }
}
