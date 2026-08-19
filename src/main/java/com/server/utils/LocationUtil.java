package com.server.utils;

import org.bukkit.Location;
import org.bukkit.Material;
import org.bukkit.World;
import org.bukkit.block.Block;
import org.bukkit.configuration.ConfigurationSection;

/**
 * Helpers for serializing locations to/from config and finding safe teleport spots.
 */
public final class LocationUtil {

    private LocationUtil() {
    }

    public static void save(ConfigurationSection section, Location location) {
        section.set("world", location.getWorld().getName());
        section.set("x", location.getX());
        section.set("y", location.getY());
        section.set("z", location.getZ());
        section.set("yaw", location.getYaw());
        section.set("pitch", location.getPitch());
    }

    public static Location load(ConfigurationSection section) {
        if (section == null) {
            return null;
        }
        World world = org.bukkit.Bukkit.getWorld(section.getString("world", ""));
        if (world == null) {
            return null;
        }
        double x = section.getDouble("x");
        double y = section.getDouble("y");
        double z = section.getDouble("z");
        float yaw = (float) section.getDouble("yaw");
        float pitch = (float) section.getDouble("pitch");
        return new Location(world, x, y, z, yaw, pitch);
    }

    /**
     * Checks whether a location is safe to teleport a player to (not inside solid
     * blocks, not suffocating, and not above the void).
     */
    public static boolean isSafe(Location location) {
        if (location == null || location.getWorld() == null) {
            return false;
        }
        World world = location.getWorld();
        if (location.getY() < 1) {
            return false;
        }
        Block feet = location.getBlock();
        Block head = feet.getRelative(0, 1, 0);
        Block ground = feet.getRelative(0, -1, 0);

        if (feet.getType().isSolid() || head.getType().isSolid()) {
            return false;
        }
        if (!ground.getType().isSolid() && ground.getType() != Material.WATER
                && ground.getType() != Material.STATIONARY_WATER) {
            return false;
        }
        return feet.getType() != Material.LAVA && feet.getType() != Material.STATIONARY_LAVA;
    }

    /**
     * Searches upward from the given location for the nearest safe teleport
     * location, returning null if none is found within range.
     */
    public static Location findSafeLocation(Location origin) {
        if (isSafe(origin)) {
            return origin;
        }
        World world = origin.getWorld();
        int highestY = world.getHighestBlockYAt(origin);
        Location candidate = origin.clone();
        candidate.setY(highestY + 1);
        if (isSafe(candidate)) {
            return candidate;
        }
        return null;
    }
}
