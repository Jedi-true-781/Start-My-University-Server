package smp.homes;

/**
 * A plain, Bukkit-independent snapshot of a location (world name + exact
 * coordinates). Deliberately not org.bukkit.Location, so this class and
 * everything that uses it can be unit tested without a running server.
 * The thin Bukkit-glue layer (smp.commands.HomeCommand) converts to/from
 * a real Location when it actually needs to teleport a player.
 */
public final class HomeLocation {

    private final String world;
    private final double x;
    private final double y;
    private final double z;
    private final float yaw;
    private final float pitch;

    public HomeLocation(String world, double x, double y, double z, float yaw, float pitch) {
        if (world == null || world.isEmpty()) {
            throw new IllegalArgumentException("world must not be empty");
        }
        this.world = world;
        this.x = x;
        this.y = y;
        this.z = z;
        this.yaw = yaw;
        this.pitch = pitch;
    }

    public String getWorld() {
        return world;
    }

    public double getX() {
        return x;
    }

    public double getY() {
        return y;
    }

    public double getZ() {
        return z;
    }

    public float getYaw() {
        return yaw;
    }

    public float getPitch() {
        return pitch;
    }

    @Override
    public String toString() {
        return String.format("%s @ %.1f, %.1f, %.1f", world, x, y, z);
    }
}
