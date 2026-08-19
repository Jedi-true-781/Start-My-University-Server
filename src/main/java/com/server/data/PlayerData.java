package com.server.data;

import org.bukkit.Location;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/**
 * In-memory representation of a player's persistent profile: identity,
 * last known location, homes, economy balance, moderation state and stats.
 * Instances are loaded/saved by PlayerManager / DatabaseManager.
 */
public class PlayerData {

    private final UUID uuid;
    private String lastKnownName;
    private Location lastLocation;
    private Location respawnPoint;
    private final Map<String, Home> homes = new HashMap<>();
    private double balance;
    private final PlayerStats stats = new PlayerStats();

    private boolean muted;
    private long muteExpiry;
    private String muteReason;

    private boolean banned;
    private String banReason;
    private long banExpiry;

    public PlayerData(UUID uuid, String lastKnownName) {
        this.uuid = uuid;
        this.lastKnownName = lastKnownName;
    }

    public UUID getUuid() {
        return uuid;
    }

    public String getLastKnownName() {
        return lastKnownName;
    }

    public void setLastKnownName(String lastKnownName) {
        this.lastKnownName = lastKnownName;
    }

    public Location getLastLocation() {
        return lastLocation;
    }

    public void setLastLocation(Location lastLocation) {
        this.lastLocation = lastLocation;
    }

    public Location getRespawnPoint() {
        return respawnPoint;
    }

    public void setRespawnPoint(Location respawnPoint) {
        this.respawnPoint = respawnPoint;
    }

    public Map<String, Home> getHomes() {
        return homes;
    }

    public Home getHome(String name) {
        return homes.get(name.toLowerCase());
    }

    public void addHome(Home home) {
        homes.put(home.getName().toLowerCase(), home);
    }

    public void removeHome(String name) {
        homes.remove(name.toLowerCase());
    }

    public double getBalance() {
        return balance;
    }

    public void setBalance(double balance) {
        this.balance = balance;
    }

    public PlayerStats getStats() {
        return stats;
    }

    public boolean isMuted() {
        if (muted && muteExpiry > 0 && System.currentTimeMillis() > muteExpiry) {
            muted = false;
        }
        return muted;
    }

    public void mute(long durationMillis, String reason) {
        this.muted = true;
        this.muteExpiry = durationMillis > 0 ? System.currentTimeMillis() + durationMillis : 0;
        this.muteReason = reason;
    }

    public void unmute() {
        this.muted = false;
        this.muteExpiry = 0;
        this.muteReason = null;
    }

    public String getMuteReason() {
        return muteReason;
    }

    public long getMuteExpiry() {
        return muteExpiry;
    }

    public boolean isBanned() {
        if (banned && banExpiry > 0 && System.currentTimeMillis() > banExpiry) {
            banned = false;
        }
        return banned;
    }

    public void ban(long durationMillis, String reason) {
        this.banned = true;
        this.banExpiry = durationMillis > 0 ? System.currentTimeMillis() + durationMillis : 0;
        this.banReason = reason;
    }

    public void unban() {
        this.banned = false;
        this.banExpiry = 0;
        this.banReason = null;
    }

    public String getBanReason() {
        return banReason;
    }

    public long getBanExpiry() {
        return banExpiry;
    }
}
