package smp.homes;

import java.sql.SQLException;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Business rules for private homes: name validation, the configurable
 * per-player limit (0 = unlimited, matching the "free and unlimited by
 * default" requirement), and duplicate/rename/delete handling. Contains
 * no Bukkit dependency - the command layer (smp.commands.HomeCommand)
 * is the only thing that touches org.bukkit.* for this feature, which is
 * what makes everything in this class unit-testable without a server.
 */
public class HomeService {

    // Letters, numbers, underscore, hyphen. Keeps names safe for chat,
    // GUIs, and the database alike.
    private static final Pattern VALID_NAME = Pattern.compile("^[A-Za-z0-9_-]{1,32}$");

    private final HomeRepository repository;
    private final int maxHomes;

    /**
     * @param maxHomes 0 (or negative) means unlimited, matching the
     *                 "free private homes, unlimited by default, with an
     *                 optional configurable maximum" requirement.
     */
    public HomeService(HomeRepository repository, int maxHomes) {
        this.repository = repository;
        this.maxHomes = maxHomes;
    }

    public enum Result {
        CREATED,
        UPDATED_EXISTING,
        INVALID_NAME,
        LIMIT_REACHED,
        NOT_FOUND,
        NAME_TAKEN
    }

    public static boolean isValidName(String name) {
        return name != null && VALID_NAME.matcher(name).matches();
    }

    public List<Home> list(UUID owner) throws SQLException {
        return repository.findAllForOwner(owner);
    }

    public Optional<Home> find(UUID owner, String name) throws SQLException {
        return repository.find(owner, name);
    }

    public boolean hasReachedLimit(UUID owner) throws SQLException {
        if (maxHomes <= 0) {
            return false;
        }
        return repository.countForOwner(owner) >= maxHomes;
    }

    /** Creates a new home, or moves an existing one with the same name - this never costs money. */
    public Result setHome(UUID owner, String name, HomeLocation location) throws SQLException {
        if (!isValidName(name)) {
            return Result.INVALID_NAME;
        }

        Optional<Home> existing = repository.find(owner, name);
        if (existing.isPresent()) {
            repository.updateLocation(owner, name, location);
            return Result.UPDATED_EXISTING;
        }

        if (hasReachedLimit(owner)) {
            return Result.LIMIT_REACHED;
        }

        repository.insert(owner, new Home(name, location));
        return Result.CREATED;
    }

    public Result moveHome(UUID owner, String name, HomeLocation newLocation) throws SQLException {
        if (repository.find(owner, name).isEmpty()) {
            return Result.NOT_FOUND;
        }
        repository.updateLocation(owner, name, newLocation);
        return Result.UPDATED_EXISTING;
    }

    public Result renameHome(UUID owner, String oldName, String newName) throws SQLException {
        if (!isValidName(newName)) {
            return Result.INVALID_NAME;
        }
        if (repository.find(owner, oldName).isEmpty()) {
            return Result.NOT_FOUND;
        }
        if (repository.find(owner, newName).isPresent()) {
            return Result.NAME_TAKEN;
        }
        repository.rename(owner, oldName, newName);
        return Result.UPDATED_EXISTING;
    }

    public boolean deleteHome(UUID owner, String name) throws SQLException {
        return repository.delete(owner, name);
    }
}
