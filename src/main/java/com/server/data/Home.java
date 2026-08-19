package com.server.data;

import org.bukkit.Location;

/**
 * A single named home location belonging to a player.
 */
public class Home {

    private final String name;
    private Location location;

    public Home(String name, Location location) {
        this.name = name;
        this.location = location;
    }

    public String getName() {
        return name;
    }

    public Location getLocation() {
        return location;
    }

    public void setLocation(Location location) {
        this.location = location;
    }
}
