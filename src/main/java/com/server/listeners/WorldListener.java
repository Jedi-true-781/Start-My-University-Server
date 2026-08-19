package com.server.listeners;

import com.server.ServerPlugin;
import org.bukkit.entity.EntityType;
import org.bukkit.event.EventHandler;
import org.bukkit.event.Listener;
import org.bukkit.event.entity.CreatureSpawnEvent;
import org.bukkit.event.weather.WeatherChangeEvent;
import org.bukkit.event.world.WorldLoadEvent;
import org.bukkit.event.world.WorldUnloadEvent;

import java.util.logging.Level;

/**
 * World lifecycle logging, natural-weather toggling, and basic hostile-mob
 * spawn filtering driven by per-world config.
 */
public class WorldListener implements Listener {

    private final ServerPlugin plugin;

    public WorldListener(ServerPlugin plugin) {
        this.plugin = plugin;
    }

    @EventHandler
    public void onWorldLoad(WorldLoadEvent event) {
        plugin.getLogger().log(Level.INFO, "World loaded: " + event.getWorld().getName());
    }

    @EventHandler
    public void onWorldUnload(WorldUnloadEvent event) {
        plugin.getLogger().log(Level.INFO, "World unloaded: " + event.getWorld().getName());
    }

    @EventHandler
    public void onWeatherChange(WeatherChangeEvent event) {
        if (!plugin.getConfigManager().getConfig().getBoolean("world.weather-enabled", true) && event.toWeatherState()) {
            event.setCancelled(true);
        }
    }

    @EventHandler(ignoreCancelled = true)
    public void onCreatureSpawn(CreatureSpawnEvent event) {
        if (event.getSpawnReason() != CreatureSpawnEvent.SpawnReason.NATURAL) {
            return;
        }
        if (!plugin.getConfigManager().getConfig().getBoolean("world.hostile-spawning-enabled", true)
                && isHostile(event.getEntityType())) {
            event.setCancelled(true);
        }
    }

    private boolean isHostile(EntityType type) {
        switch (type) {
            case ZOMBIE:
            case SKELETON:
            case CREEPER:
            case SPIDER:
            case ENDERMAN:
            case WITCH:
            case SLIME:
                return true;
            default:
                return false;
        }
    }
}
