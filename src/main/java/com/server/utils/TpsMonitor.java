package com.server.utils;

import org.bukkit.Bukkit;
import org.bukkit.plugin.Plugin;
import org.bukkit.scheduler.BukkitTask;

import java.util.logging.Level;

/**
 * Lightweight TPS estimator: measures wall-clock time between fixed-size
 * batches of ticks and compares against the expected 50ms/tick, logging a
 * warning when the server dips below the configured threshold.
 */
public class TpsMonitor {

    private static final int SAMPLE_TICKS = 100;

    private final Plugin plugin;
    private double lastTps = 20.0;
    private long lastSampleStart;
    private int tickCounter;
    private BukkitTask task;

    public TpsMonitor(Plugin plugin) {
        this.plugin = plugin;
    }

    public void start(double warningThreshold) {
        lastSampleStart = System.currentTimeMillis();
        task = Bukkit.getScheduler().runTaskTimer(plugin, () -> {
            tickCounter++;
            if (tickCounter >= SAMPLE_TICKS) {
                long now = System.currentTimeMillis();
                long elapsed = now - lastSampleStart;
                double expected = SAMPLE_TICKS * 50.0;
                lastTps = Math.min(20.0, 20.0 * (expected / Math.max(elapsed, 1)));
                tickCounter = 0;
                lastSampleStart = now;

                if (lastTps < warningThreshold) {
                    plugin.getLogger().log(Level.WARNING,
                            String.format("Low TPS detected: %.2f (threshold %.2f)", lastTps, warningThreshold));
                }
            }
        }, 1L, 1L);
    }

    public double getTps() {
        return lastTps;
    }

    public void stop() {
        if (task != null) {
            task.cancel();
        }
    }
}
