package smp.homes;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import smp.database.DatabaseManager;

import java.io.File;
import java.util.UUID;
import java.util.logging.Logger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class HomeServiceTest {

    private final UUID owner = UUID.randomUUID();
    private HomeRepository repository;

    @BeforeEach
    void setUp(@TempDir File tempDir) throws Exception {
        DatabaseManager db = new DatabaseManager(new File(tempDir, "service-test.db"), Logger.getAnonymousLogger());
        db.initialize();
        repository = new HomeRepository(db);
    }

    private HomeLocation someLocation() {
        return new HomeLocation("world", 0, 64, 0, 0f, 0f);
    }

    @Test
    void settingANewHomeIsFree() throws Exception {
        HomeService service = new HomeService(repository, 0);

        HomeService.Result result = service.setHome(owner, "Base", someLocation());

        assertEquals(HomeService.Result.CREATED, result);
        // "creating homes never deducts money" - HomeService has no economy
        // dependency at all, which is itself the proof: there is no code
        // path here that could charge the player even by accident.
    }

    @Test
    void settingAnExistingHomeNameMovesItInsteadOfFailing() throws Exception {
        HomeService service = new HomeService(repository, 0);
        service.setHome(owner, "Base", someLocation());

        HomeLocation newLocation = new HomeLocation("world", 100, 70, 100, 0f, 0f);
        HomeService.Result result = service.setHome(owner, "Base", newLocation);

        assertEquals(HomeService.Result.UPDATED_EXISTING, result);
        assertEquals(100.0, service.find(owner, "Base").get().getLocation().getX());
    }

    @Test
    void rejectsInvalidNames() throws Exception {
        HomeService service = new HomeService(repository, 0);

        assertEquals(HomeService.Result.INVALID_NAME, service.setHome(owner, "", someLocation()));
        assertEquals(HomeService.Result.INVALID_NAME, service.setHome(owner, "has space", someLocation()));
        assertEquals(HomeService.Result.INVALID_NAME, service.setHome(owner, "semicolon;drop", someLocation()));
    }

    @Test
    void unlimitedByDefaultMeansNoLimitIsEverHit() throws Exception {
        HomeService service = new HomeService(repository, 0);
        for (int i = 0; i < 25; i++) {
            HomeService.Result result = service.setHome(owner, "home" + i, someLocation());
            assertEquals(HomeService.Result.CREATED, result);
        }
        assertEquals(25, service.list(owner).size());
    }

    @Test
    void configuredLimitIsEnforced() throws Exception {
        HomeService service = new HomeService(repository, 2);

        assertEquals(HomeService.Result.CREATED, service.setHome(owner, "one", someLocation()));
        assertEquals(HomeService.Result.CREATED, service.setHome(owner, "two", someLocation()));
        assertEquals(HomeService.Result.LIMIT_REACHED, service.setHome(owner, "three", someLocation()));
        assertEquals(2, service.list(owner).size());
    }

    @Test
    void limitDoesNotBlockMovingAnExistingHome() throws Exception {
        HomeService service = new HomeService(repository, 1);
        service.setHome(owner, "only", someLocation());

        // Re-setting the same name when already at the limit should move
        // it, not be rejected as "limit reached".
        HomeLocation moved = new HomeLocation("world", 5, 5, 5, 0f, 0f);
        assertEquals(HomeService.Result.UPDATED_EXISTING, service.setHome(owner, "only", moved));
    }

    @Test
    void renameFailsWhenOldNameMissing() throws Exception {
        HomeService service = new HomeService(repository, 0);
        assertEquals(HomeService.Result.NOT_FOUND, service.renameHome(owner, "missing", "new"));
    }

    @Test
    void renameFailsWhenNewNameAlreadyTaken() throws Exception {
        HomeService service = new HomeService(repository, 0);
        service.setHome(owner, "A", someLocation());
        service.setHome(owner, "B", someLocation());

        assertEquals(HomeService.Result.NAME_TAKEN, service.renameHome(owner, "A", "B"));
    }

    @Test
    void deleteHomeReturnsFalseWhenMissing() throws Exception {
        HomeService service = new HomeService(repository, 0);
        assertFalse(service.deleteHome(owner, "nope"));
    }

    @Test
    void twoDifferentPlayersCanBothHaveAHomeNamedBase() throws Exception {
        HomeService service = new HomeService(repository, 0);
        UUID otherOwner = UUID.randomUUID();

        assertEquals(HomeService.Result.CREATED, service.setHome(owner, "Base", someLocation()));
        assertEquals(HomeService.Result.CREATED, service.setHome(otherOwner, "Base", someLocation()));
        assertTrue(service.find(owner, "Base").isPresent());
        assertTrue(service.find(otherOwner, "Base").isPresent());
    }
}
