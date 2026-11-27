package smp.homes;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import smp.database.DatabaseManager;

import java.io.File;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.logging.Logger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class HomeRepositoryTest {

    private HomeRepository repository;
    private final UUID owner = UUID.randomUUID();

    @BeforeEach
    void setUp(@TempDir File tempDir) throws Exception {
        DatabaseManager db = new DatabaseManager(new File(tempDir, "homes-test.db"), Logger.getAnonymousLogger());
        db.initialize();
        repository = new HomeRepository(db);
    }

    private HomeLocation someLocation() {
        return new HomeLocation("world", 10.5, 64, -20.25, 90f, 0f);
    }

    @Test
    void insertAndFindRoundTrips() throws Exception {
        repository.insert(owner, new Home("Base", someLocation()));

        Optional<Home> found = repository.find(owner, "Base");
        assertTrue(found.isPresent());
        assertEquals("Base", found.get().getName());
        assertEquals("world", found.get().getLocation().getWorld());
        assertEquals(10.5, found.get().getLocation().getX());
    }

    @Test
    void findIsCaseInsensitive() throws Exception {
        repository.insert(owner, new Home("MiningBase", someLocation()));

        assertTrue(repository.find(owner, "miningbase").isPresent());
        assertTrue(repository.find(owner, "MININGBASE").isPresent());
    }

    @Test
    void differentOwnersCanUseTheSameHomeName() throws Exception {
        UUID otherOwner = UUID.randomUUID();
        repository.insert(owner, new Home("Base", someLocation()));
        repository.insert(otherOwner, new Home("Base", someLocation()));

        assertTrue(repository.find(owner, "Base").isPresent());
        assertTrue(repository.find(otherOwner, "Base").isPresent());
        assertEquals(1, repository.countForOwner(owner));
        assertEquals(1, repository.countForOwner(otherOwner));
    }

    @Test
    void renameMovesToNewNameAndOldNameNoLongerResolves() throws Exception {
        repository.insert(owner, new Home("Old", someLocation()));
        assertTrue(repository.rename(owner, "Old", "New"));

        assertFalse(repository.find(owner, "Old").isPresent());
        assertTrue(repository.find(owner, "New").isPresent());
    }

    @Test
    void updateLocationChangesCoordinatesButKeepsName() throws Exception {
        repository.insert(owner, new Home("Base", someLocation()));
        HomeLocation moved = new HomeLocation("world_nether", 1, 2, 3, 0f, 0f);

        assertTrue(repository.updateLocation(owner, "Base", moved));

        Optional<Home> found = repository.find(owner, "Base");
        assertTrue(found.isPresent());
        assertEquals("world_nether", found.get().getLocation().getWorld());
        assertEquals(1.0, found.get().getLocation().getX());
    }

    @Test
    void deleteRemovesOnlyTheNamedHome() throws Exception {
        repository.insert(owner, new Home("Keep", someLocation()));
        repository.insert(owner, new Home("Remove", someLocation()));

        assertTrue(repository.delete(owner, "Remove"));

        List<Home> remaining = repository.findAllForOwner(owner);
        assertEquals(1, remaining.size());
        assertEquals("Keep", remaining.get(0).getName());
    }

    @Test
    void deletingNonExistentHomeReturnsFalse() throws Exception {
        assertFalse(repository.delete(owner, "DoesNotExist"));
    }

    @Test
    void dataSurvivesReopeningTheDatabase(@TempDir File tempDir) throws Exception {
        File dbFile = new File(tempDir, "persist-test.db");
        DatabaseManager db1 = new DatabaseManager(dbFile, Logger.getAnonymousLogger());
        db1.initialize();
        new HomeRepository(db1).insert(owner, new Home("Base", someLocation()));
        db1.close();

        // Simulates a server restart.
        DatabaseManager db2 = new DatabaseManager(dbFile, Logger.getAnonymousLogger());
        db2.initialize();
        Optional<Home> found = new HomeRepository(db2).find(owner, "Base");
        assertTrue(found.isPresent(), "home should still exist after reopening the database file");
        db2.close();
    }
}
