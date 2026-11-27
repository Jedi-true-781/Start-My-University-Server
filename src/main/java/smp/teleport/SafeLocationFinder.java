package smp.teleport;

import org.bukkit.Location;
import org.bukkit.Material;
import org.bukkit.World;
import org.bukkit.block.Block;

/**
 * Checks whether a location is safe to teleport a player into (not
 * suffocating in a solid block, not standing over the void or lava), and
 * can search for the nearest safe spot when the exact requested location
 * isn't safe. This is Bukkit-glue code - it needs real Block/World data
 * from a running server, so unlike the rest of smp.teleport it cannot be
 * unit tested in this sandbox. Reviewed carefully by hand instead; please
 * actually exercise `/rtp` and `/home` into a nether base, over water,
 * and near lava once the server boots (see SETUP_GUIDE.md) and report
 * back what happens so this can move from "reviewed" to "verified."
 */
public final class SafeLocationFinder {

    private SafeLocationFinder() {
    }

    public static boolean isSafe(Location location) {
        if (location == null || location.getWorld() == null) {
            return false;
        }
        if (location.getY() < location.getWorld().getMinHeight() + 1) {
            return false;
        }

        Block feet = location.getBlock();
        Block head = feet.getRelative(0, 1, 0);
        Block ground = feet.getRelative(0, -1, 0);

        if (feet.getType().isSolid() || head.getType().isSolid()) {
            return false;
        }
        if (isDangerous(feet.getType()) || isDangerous(ground.getType())) {
            return false;
        }
        return ground.getType().isSolid() || ground.getType() == Material.WATER;
    }

    private static boolean isDangerous(Material material) {
        return material == Material.LAVA || material == Material.FIRE
                || material == Material.MAGMA_BLOCK || material == Material.CAMPFIRE
                || material == Material.SOUL_CAMPFIRE;
    }

    /**
     * Searches upward from the highest solid block at the given X/Z for a
     * safe spot, returning null if nothing safe is found. Used when a
     * stored home/warp location turns out to be unsafe (e.g. a player
     * built over it) rather than refusing the teleport outright.
     */
    public static Location findNearestSafe(Location origin) {
        if (isSafe(origin)) {
            return origin;
        }
        World world = origin.getWorld();
        if (world == null) {
            return null;
        }
        int highestY = world.getHighestBlockYAt(origin.getBlockX(), origin.getBlockZ());
        Location candidate = origin.clone();
        candidate.setY(highestY + 1);
        return isSafe(candidate) ? candidate : null;
    }
}
