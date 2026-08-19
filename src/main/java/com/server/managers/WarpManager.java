package com.server.managers;

import com.server.ServerPlugin;
import com.server.data.Warp;
import com.server.utils.FileUtil;
import com.server.utils.LocationUtil;
import org.bukkit.Location;
import org.bukkit.configuration.ConfigurationSection;
import org.bukkit.configuration.file.YamlConfiguration;

import java.util.Collections;
import java.util.Map;
import java.util.TreeMap;

/**
 * Manages server-wide warp points, backed by warps.yml. Warp names are
 * case-insensitive.
 */
public class WarpManager {

    private final ServerPlugin plugin;
    private final Map<String, Warp> warps = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
    private YamlConfiguration warpsConfig;

    public WarpManager(ServerPlugin plugin) {
        this.plugin = plugin;
    }

    public void load() {
        warpsConfig = FileUtil.loadYaml(plugin, "warps.yml");
        warps.clear();
        ConfigurationSection section = warpsConfig.getConfigurationSection("warps");
        if (section == null) {
            return;
        }
        for (String name : section.getKeys(false)) {
            Location location = LocationUtil.load(section.getConfigurationSection(name));
            if (location != null) {
                warps.put(name, new Warp(name, location));
            } else {
                plugin.getLogger().warning("Skipped warp '" + name + "' - world not loaded or data invalid.");
            }
        }
    }

    public void save() {
        warpsConfig.set("warps", null);
        for (Warp warp : warps.values()) {
            LocationUtil.save(warpsConfig.createSection("warps." + warp.getName()), warp.getLocation());
        }
        FileUtil.save(plugin, warpsConfig, "warps.yml");
    }

    public boolean exists(String name) {
        return warps.containsKey(name);
    }

    public Warp getWarp(String name) {
        return warps.get(name);
    }

    public void setWarp(String name, Location location) {
        warps.put(name, new Warp(name, location));
        save();
    }

    public boolean deleteWarp(String name) {
        boolean removed = warps.remove(name) != null;
        if (removed) {
            save();
        }
        return removed;
    }

    public Map<String, Warp> getWarps() {
        return Collections.unmodifiableMap(warps);
    }
}
