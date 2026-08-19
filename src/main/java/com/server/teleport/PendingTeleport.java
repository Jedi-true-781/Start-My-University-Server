package com.server.teleport;

import org.bukkit.Location;
import org.bukkit.scheduler.BukkitTask;

/**
 * Tracks an in-progress teleport warmup so movement/damage listeners can
 * cancel it before the scheduled task fires.
 */
public class PendingTeleport {

    private final Location origin;
    private final BukkitTask task;

    public PendingTeleport(Location origin, BukkitTask task) {
        this.origin = origin;
        this.task = task;
    }

    public Location getOrigin() {
        return origin;
    }

    public void cancel() {
        task.cancel();
    }
}
